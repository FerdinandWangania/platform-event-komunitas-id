import { afterEach, describe, expect, it } from "vitest";
import { createSmtpEmailProvider } from "@/adapters/email/smtp/provider";
import type { SendEmailInput } from "@/adapters/email/types";
import { createLogger } from "@/lib/logger";
import {
  startFakeSmtpServer,
  type FakeSmtpServer,
} from "../helpers/fake-smtp-server";

const input: SendEmailInput = {
  to: "peserta@example.test",
  template: "ticket_confirmation",
  variables: {
    recipientName: "Budi",
    eventName: "Workshop Uji",
    ticketUrl: "https://app.example.test/tiket/abc",
  },
  idempotencyKey: "ticket:abc",
};

function captureLogger() {
  const lines: string[] = [];
  const logger = createLogger({
    level: "debug",
    stream: {
      write(chunk) {
        lines.push(chunk);
      },
    },
  });
  return { logger, output: () => lines.join("") };
}

let server: FakeSmtpServer | undefined;

afterEach(async () => {
  if (server) {
    await server.close();
    server = undefined;
  }
});

describe("provider email SMTP", () => {
  it("TC-004-01 mengirim pesan ke server SMTP lokal", async () => {
    server = await startFakeSmtpServer();
    const { logger, output } = captureLogger();
    const provider = createSmtpEmailProvider({
      host: server.host,
      port: server.port,
      secure: false,
      from: "Platform Event Komunitas <no-reply@example.test>",
      logger,
    });

    const result = await provider.send(input);

    expect(provider.name).toBe("smtp");
    expect(result.status).toBe("sent");
    expect(result.providerMessageId).toBeTruthy();
    expect(server.messages).toHaveLength(1);
    const message = server.messages[0]!;
    expect(message.from).toBe("no-reply@example.test");
    expect(message.to).toEqual(["peserta@example.test"]);
    expect(message.raw).toContain("To: peserta@example.test");
    expect(message.raw).toMatch(/Idempotency-Key: ticket:abc/i);
    expect(message.raw).toContain("Subject:");
    expect(output()).toBe("");
  });

  it("mengembalikan failed dan mencatat error saat SMTP tidak dapat dihubungi", async () => {
    const closed = await startFakeSmtpServer();
    const closedPort = closed.port;
    await closed.close();
    const { logger, output } = captureLogger();
    const provider = createSmtpEmailProvider({
      host: "127.0.0.1",
      port: closedPort,
      secure: false,
      from: "Platform Event Komunitas <no-reply@example.test>",
      logger,
    });

    const result = await provider.send(input);

    expect(result.status).toBe("failed");
    expect(result.errorCode).toBe("SMTP_CONNECTION_FAILED");
    expect(result.retryable).toBe(true);
    const log = output();
    expect(log).toContain("email_send_failed");
    expect(log).toContain("smtp");
    expect(log).toContain("email_hash");
    expect(log).not.toContain("peserta@example.test");
    expect(log).not.toContain(input.variables.ticketUrl!);
  });

  it("menolak konfigurasi kredensial SMTP yang tidak lengkap", () => {
    expect(() =>
      createSmtpEmailProvider({
        host: "localhost",
        port: 1025,
        secure: false,
        user: "user",
        from: "Platform Event Komunitas <no-reply@example.test>",
      }),
    ).toThrow(/SMTP_USER dan SMTP_PASSWORD/);
  });
});
