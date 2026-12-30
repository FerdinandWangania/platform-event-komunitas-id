import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { createSmtpEmailProvider } from "@/adapters/email/smtp/provider";
import { createLogger } from "@/lib/logger";

const mailpitBaseUrl =
  process.env.MAILPIT_BASE_URL?.trim() || "http://127.0.0.1:8025";
const smtpHost = process.env.SMTP_HOST?.trim() || "127.0.0.1";
const smtpPort = Number.parseInt(process.env.SMTP_PORT ?? "1025", 10) || 1025;

type MailpitSummary = {
  ID: string;
  Subject: string;
  To?: Array<{ Address?: string }>;
  From?: { Address?: string };
};

type MailpitDetail = MailpitSummary & {
  Text?: string;
  HTML?: string;
};

describe("email SMTP ke Mailpit", () => {
  it("TC-004-01 email lokal masuk Mailpit dan tidak dikirim ke internet", async () => {
    const unique = randomUUID();
    const subjectPart = `US-004-${unique}`;
    const eventName = `Workshop ${subjectPart}`;
    const recipient = `peserta-${unique}@example.test`;
    const ticketUrl = `https://app.example.test/tiket/${unique}?token=rahasia`;
    const provider = createSmtpEmailProvider({
      host: smtpHost,
      port: smtpPort,
      secure: false,
      from: "Platform Event Komunitas <no-reply@example.test>",
      logger: createLogger({
        level: "error",
        stream: { write() {} },
      }),
    });

    const result = await provider.send({
      to: recipient,
      template: "ticket_confirmation",
      variables: {
        recipientName: "Peserta Uji",
        eventName,
        ticketUrl,
      },
      idempotencyKey: `ticket:${unique}`,
    });

    expect(result.status).toBe("sent");
    expect(result.providerMessageId).toBeTruthy();

    const summary = await waitForMailpitMessage(subjectPart);
    expect(summary.Subject).toContain(subjectPart);
    expect(summary.To?.[0]?.Address?.toLowerCase()).toBe(recipient);

    const detailResponse = await fetch(
      `${mailpitBaseUrl}/api/v1/message/${encodeURIComponent(summary.ID)}`,
      { signal: AbortSignal.timeout(5_000) },
    );
    expect(detailResponse.ok).toBe(true);
    const detail = (await detailResponse.json()) as MailpitDetail;
    expect(detail.From?.Address?.toLowerCase()).toBe("no-reply@example.test");
    expect(detail.Text ?? "").toContain(ticketUrl);
    expect(detail.Text ?? "").toContain(eventName);
    expect(detail.HTML ?? "").toContain(ticketUrl);
  }, 30_000);
});

async function waitForMailpitMessage(
  subjectPart: string,
): Promise<MailpitSummary> {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const response = await fetch(
      `${mailpitBaseUrl}/api/v1/messages?limit=100`,
      { signal: AbortSignal.timeout(5_000) },
    );
    if (response.ok) {
      const body = (await response.json()) as {
        messages?: MailpitSummary[];
      };
      const match = (body.messages ?? []).find((message) =>
        message.Subject.includes(subjectPart),
      );
      if (match) {
        return match;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error("Email uji tidak ditemukan di Mailpit.");
}
