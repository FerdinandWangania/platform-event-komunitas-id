import { z } from "zod";
import {
  EMAIL_TEMPLATES,
  EmailValidationError,
  type EmailTemplate,
  type EmailVariables,
  type SendEmailInput,
} from "./types";

export type RenderedEmail = {
  subject: string;
  text: string;
  html: string;
};

type TemplateAction = {
  label: string;
  url: string;
};

type BuiltTemplate = {
  subject: string;
  paragraphs: string[];
  action?: TemplateAction;
  notes?: string[];
};

type TemplateDefinition = {
  required: readonly string[];
  urlKeys?: readonly string[];
  build: (variables: EmailVariables) => BuiltTemplate;
};

const VARIABLE_KEY_PATTERN = /^[A-Za-z][A-Za-z0-9_]{0,40}$/;
const EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const IDEMPOTENCY_PATTERN = /^[A-Za-z0-9._:-]{1,200}$/;
const MAX_URL_LENGTH = 2048;

const sendEmailInputSchema = z
  .object({
    to: z
      .string()
      .trim()
      .min(3)
      .max(254)
      .refine((value) => EMAIL_PATTERN.test(value)),
    template: z.enum(EMAIL_TEMPLATES),
    variables: z
      .record(z.string().regex(VARIABLE_KEY_PATTERN), z.string().max(2000))
      .refine((value) => Object.keys(value).length <= 30),
    idempotencyKey: z
      .string()
      .trim()
      .refine((value) => IDEMPOTENCY_PATTERN.test(value)),
  })
  .strict();

const TEMPLATE_DEFINITIONS: Record<EmailTemplate, TemplateDefinition> = {
  magic_link: {
    required: ["link"],
    urlKeys: ["link"],
    build: (v) => ({
      subject: "Masuk ke Platform Event Komunitas",
      paragraphs: [
        "Klik tombol di bawah untuk masuk ke akun Anda. Tautan ini hanya dapat digunakan sekali.",
      ],
      action: { label: "Masuk", url: valueOf(v, "link") },
      notes: [
        "Tautan berlaku selama 15 menit. Abaikan email ini jika Anda tidak memintanya.",
      ],
    }),
  },
  step_up: {
    required: ["link"],
    urlKeys: ["link"],
    build: (v) => {
      const actionName = valueOf(v, "action");
      return {
        subject: "Konfirmasi aksi sensitif",
        paragraphs: [
          actionName
            ? `Kami menerima permintaan untuk melakukan aksi sensitif: ${actionName}.`
            : "Kami menerima permintaan untuk melakukan aksi sensitif di akun Anda.",
        ],
        action: { label: "Konfirmasi aksi", url: valueOf(v, "link") },
        notes: [
          "Tautan berlaku selama 15 menit dan hanya dapat digunakan sekali. Abaikan email ini jika Anda tidak memintanya.",
        ],
      };
    },
  },
  invitation: {
    required: ["link", "communityName"],
    urlKeys: ["link"],
    build: (v) => {
      const inviter = valueOf(v, "inviterName");
      const community = valueOf(v, "communityName");
      return {
        subject: `Undangan bergabung ke ${community}`,
        paragraphs: [
          inviter
            ? `${inviter} mengundang Anda untuk bergabung dengan ${community}.`
            : `Anda diundang untuk bergabung dengan ${community}.`,
        ],
        action: { label: "Terima undangan", url: valueOf(v, "link") },
        notes: [
          "Undangan ini hanya berlaku untuk alamat email yang menerimanya.",
        ],
      };
    },
  },
  ticket_confirmation: {
    required: ["eventName", "ticketUrl"],
    urlKeys: ["ticketUrl"],
    build: (v) => ({
      subject: `Tiket Anda untuk ${valueOf(v, "eventName")}`,
      paragraphs: [
        `Terima kasih telah mendaftar untuk ${valueOf(v, "eventName")}.`,
        ...eventDetails(v),
        "Gunakan halaman tiket saat check-in.",
      ],
      action: { label: "Lihat tiket", url: valueOf(v, "ticketUrl") },
      notes: ["Simpan email ini sampai event selesai."],
    }),
  },
  ticket_resend: {
    required: ["eventName", "ticketUrl"],
    urlKeys: ["ticketUrl"],
    build: (v) => ({
      subject: `Kirim ulang tiket: ${valueOf(v, "eventName")}`,
      paragraphs: [
        `Berikut tautan tiket Anda untuk ${valueOf(v, "eventName")}.`,
        ...eventDetails(v),
        "Tautan yang sama tetap berlaku sampai masa berlaku tiket berakhir.",
      ],
      action: { label: "Lihat tiket", url: valueOf(v, "ticketUrl") },
    }),
  },
  online_event_reminder: {
    required: ["eventName", "ticketUrl"],
    urlKeys: ["ticketUrl"],
    build: (v) => ({
      subject: `Pengingat event online: ${valueOf(v, "eventName")}`,
      paragraphs: [
        `${valueOf(v, "eventName")} akan segera berlangsung.`,
        ...eventDetails(v),
        "Tautan pertemuan tersedia di halaman tiket Anda dan hanya dapat dilihat oleh pemegang tiket valid.",
      ],
      action: { label: "Buka tiket", url: valueOf(v, "ticketUrl") },
    }),
  },
  event_updated: {
    required: ["eventName"],
    urlKeys: ["eventUrl"],
    build: (v) => {
      const eventUrl = valueOf(v, "eventUrl");
      const changes = valueOf(v, "changes");
      return {
        subject: `Perubahan event: ${valueOf(v, "eventName")}`,
        paragraphs: [
          `Ada perubahan informasi untuk ${valueOf(v, "eventName")}.`,
          ...(changes ? [changes] : []),
          ...eventDetails(v),
        ],
        ...(eventUrl
          ? { action: { label: "Lihat detail event", url: eventUrl } }
          : {}),
        notes: ["Periksa halaman event untuk informasi terbaru."],
      };
    },
  },
  event_cancelled: {
    required: ["eventName"],
    urlKeys: ["eventUrl"],
    build: (v) => {
      const eventUrl = valueOf(v, "eventUrl");
      const refundStatus = valueOf(v, "refundStatus");
      return {
        subject: `Event dibatalkan: ${valueOf(v, "eventName")}`,
        paragraphs: [
          `${valueOf(v, "eventName")} telah dibatalkan oleh organizer.`,
          ...(refundStatus
            ? [`Status refund: ${refundStatus}`]
            : ["Informasi refund akan disampaikan oleh organizer."]),
        ],
        ...(eventUrl
          ? { action: { label: "Lihat informasi event", url: eventUrl } }
          : {}),
      };
    },
  },
};

export function parseSendEmailInput(input: SendEmailInput): SendEmailInput {
  const parsed = sendEmailInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new EmailValidationError("Data email tidak valid.");
  }
  return parsed.data;
}

/**
 * Merender template email Bahasa Indonesia. Semua nilai variabel di-escape
 * sebelum masuk HTML; tautan wajib memakai http atau https.
 */
export function renderEmail(input: SendEmailInput): RenderedEmail {
  const parsed = parseSendEmailInput(input);
  const definition = TEMPLATE_DEFINITIONS[parsed.template];
  const variables = parsed.variables;

  for (const key of definition.required) {
    if (!valueOf(variables, key)) {
      throw new EmailValidationError("Variabel template tidak lengkap.");
    }
  }
  for (const key of definition.urlKeys ?? []) {
    const raw = valueOf(variables, key);
    if (raw) {
      validateHttpUrl(raw);
    }
  }

  const built = definition.build(variables);
  const subject = oneLine(built.subject);
  const recipientName = oneLine(valueOf(variables, "recipientName"));
  const greeting = recipientName ? `Halo ${recipientName},` : "Halo,";
  const paragraphs = built.paragraphs
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0);
  const notes = (built.notes ?? []).map((note) => note.trim()).filter(Boolean);
  const text = renderText(greeting, paragraphs, built.action, notes);
  const html = renderHtml(subject, greeting, paragraphs, built.action, notes);

  return { subject, text, html };
}

function valueOf(variables: EmailVariables, key: string): string {
  return variables[key]?.trim() ?? "";
}

function eventDetails(variables: EmailVariables): string[] {
  const details: string[] = [];
  const eventDate = valueOf(variables, "eventDate");
  const eventLocation = valueOf(variables, "eventLocation");
  if (eventDate) {
    details.push(`Waktu: ${eventDate}`);
  }
  if (eventLocation) {
    details.push(`Lokasi: ${eventLocation}`);
  }
  return details;
}

function validateHttpUrl(value: string): void {
  if (value.length > MAX_URL_LENGTH || /[\u0000-\u001F\u007F\s]/.test(value)) {
    throw new EmailValidationError("Tautan email tidak valid.");
  }
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new EmailValidationError("Tautan email tidak valid.");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new EmailValidationError("Tautan email tidak valid.");
  }
}

function oneLine(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function renderText(
  greeting: string,
  paragraphs: string[],
  action: TemplateAction | undefined,
  notes: string[],
): string {
  const lines: string[] = [greeting, "", ...paragraphs];
  if (action) {
    lines.push("", `${action.label}: ${action.url}`);
  }
  if (notes.length > 0) {
    lines.push("", ...notes);
  }
  lines.push("", "Email ini dikirim otomatis oleh Platform Event Komunitas.");
  return `${lines.join("\n")}\n`;
}

function renderHtml(
  subject: string,
  greeting: string,
  paragraphs: string[],
  action: TemplateAction | undefined,
  notes: string[],
): string {
  const paragraphHtml = paragraphs
    .map(
      (paragraph) =>
        `<p style="margin:0 0 16px;line-height:1.6;">${escapeHtmlWithBreaks(paragraph)}</p>`,
    )
    .join("");
  const actionHtml = action
    ? `<p style="margin:24px 0;"><a href="${escapeHtml(action.url)}" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:6px;font-weight:600;">${escapeHtml(action.label)}</a></p><p style="margin:0 0 16px;line-height:1.6;font-size:13px;color:#475569;">Jika tombol tidak berfungsi, salin tautan berikut ke browser:<br><span style="word-break:break-all;">${escapeHtml(action.url)}</span></p>`
    : "";
  const notesHtml = notes
    .map(
      (note) =>
        `<p style="margin:0 0 12px;line-height:1.6;font-size:13px;color:#475569;">${escapeHtmlWithBreaks(note)}</p>`,
    )
    .join("");

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:24px;background:#f8fafc;color:#0f172a;font-family:Arial,Helvetica,sans-serif;">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;padding:28px;">
<p style="margin:0 0 24px;font-size:13px;letter-spacing:0.04em;text-transform:uppercase;color:#0f766e;font-weight:700;">Platform Event Komunitas</p>
<h1 style="margin:0 0 20px;font-size:22px;line-height:1.3;">${escapeHtml(subject)}</h1>
<p style="margin:0 0 16px;line-height:1.6;">${escapeHtmlWithBreaks(greeting)}</p>
${paragraphHtml}
${actionHtml}
${notesHtml}
<p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #e2e8f0;line-height:1.6;font-size:12px;color:#64748b;">Email ini dikirim otomatis oleh Platform Event Komunitas.</p>
</div>
</body>
</html>
`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeHtmlWithBreaks(value: string): string {
  return escapeHtml(value).replace(/\r?\n/g, "<br>");
}
