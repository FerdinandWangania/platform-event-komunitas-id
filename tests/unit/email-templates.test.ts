import { describe, expect, it } from "vitest";
import { parseSendEmailInput, renderEmail } from "@/adapters/email/templates";
import {
  EmailValidationError,
  type SendEmailInput,
} from "@/adapters/email/types";

const baseInput: SendEmailInput = {
  to: "peserta@example.test",
  template: "magic_link",
  variables: {
    recipientName: "Budi",
    link: "https://app.example.test/masuk?token=rahasia",
  },
  idempotencyKey: "magic:123",
};

const templateSamples: SendEmailInput[] = [
  baseInput,
  {
    ...baseInput,
    template: "step_up",
    variables: {
      link: "https://app.example.test/konfirmasi?token=rahasia",
      action: "refund",
    },
  },
  {
    ...baseInput,
    template: "invitation",
    variables: {
      link: "https://app.example.test/undangan?token=rahasia",
      communityName: "Komunitas Uji",
      inviterName: "Sari",
    },
  },
  {
    ...baseInput,
    template: "ticket_confirmation",
    variables: {
      eventName: "Workshop Uji",
      ticketUrl: "https://app.example.test/tiket/123",
      eventDate: "Sabtu, 10 Januari 2027",
      eventLocation: "Jakarta",
    },
  },
  {
    ...baseInput,
    template: "ticket_resend",
    variables: {
      eventName: "Workshop Uji",
      ticketUrl: "https://app.example.test/tiket/123",
    },
  },
  {
    ...baseInput,
    template: "online_event_reminder",
    variables: {
      eventName: "Kelas Online",
      ticketUrl: "https://app.example.test/tiket/123",
    },
  },
  {
    ...baseInput,
    template: "event_updated",
    variables: {
      eventName: "Workshop Uji",
      changes: "Waktu berubah menjadi pukul 10.00 WIB.",
      eventUrl: "https://app.example.test/event/workshop",
    },
  },
  {
    ...baseInput,
    template: "event_cancelled",
    variables: {
      eventName: "Workshop Uji",
      refundStatus: "Refund sedang diproses.",
    },
  },
];

describe("template email", () => {
  it("merender magic link dengan tautan dan teks Bahasa Indonesia", () => {
    const rendered = renderEmail(baseInput);
    expect(rendered.subject).toBe("Masuk ke Platform Event Komunitas");
    expect(rendered.text).toContain("Halo Budi,");
    expect(rendered.text).toContain(baseInput.variables.link);
    expect(rendered.text).toContain("15 menit");
    expect(rendered.html).toContain('lang="id"');
    expect(rendered.html).toContain(`href="${baseInput.variables.link}"`);
  });

  it.each(templateSamples)(
    "merender template $template tanpa error",
    (input) => {
      const rendered = renderEmail(input);
      expect(rendered.subject.length).toBeGreaterThan(0);
      expect(rendered.text).toContain("Platform Event Komunitas");
      expect(rendered.html).toContain("<!doctype html>");
    },
  );

  it("meng-escape variabel HTML dan menormalkan spasi subject", () => {
    const rendered = renderEmail({
      ...baseInput,
      template: "event_updated",
      variables: {
        eventName: '<img src=x onerror=1> & "Event"',
        changes: "Baris satu\nBaris dua",
      },
    });
    expect(rendered.subject).toBe(
      'Perubahan event: <img src=x onerror=1> & "Event"',
    );
    expect(rendered.html).not.toContain("<img src=x");
    expect(rendered.html).toContain("&lt;img src=x onerror=1&gt;");
    expect(rendered.html).toContain("Baris satu<br>Baris dua");
  });

  it("menolak tautan non-http, variabel wajib kosong, dan input tidak valid", () => {
    const invalid: SendEmailInput[] = [
      { ...baseInput, variables: { link: "javascript:alert(1)" } },
      { ...baseInput, variables: { link: "https://app.example.test/a b" } },
      { ...baseInput, variables: {} },
      { ...baseInput, to: "bukan-email" },
      { ...baseInput, to: "peserta@example.test\r\nBcc: lain@example.test" },
      { ...baseInput, idempotencyKey: "kunci dengan spasi" },
      {
        ...baseInput,
        template: "event_updated",
        variables: { eventName: "   " },
      },
    ];

    for (const input of invalid) {
      expect(() => renderEmail(input)).toThrow(EmailValidationError);
    }
    expect(() =>
      parseSendEmailInput({ ...baseInput, to: "bukan-email" }),
    ).toThrow(EmailValidationError);
    expect(() =>
      parseSendEmailInput({ ...baseInput, idempotencyKey: "ada spasi" }),
    ).toThrow(EmailValidationError);
  });

  it("menolak variabel berlebih", () => {
    const variables = Object.fromEntries(
      Array.from({ length: 31 }, (_, index) => [`key${index}`, "nilai"]),
    );
    expect(() => renderEmail({ ...baseInput, variables })).toThrow(
      EmailValidationError,
    );
  });
});
