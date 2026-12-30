import nodemailer from "nodemailer";
import { createLogger, type Logger } from "@/lib/logger";
import { renderEmail } from "../templates";
import type { EmailProvider, EmailSendResult, SendEmailInput } from "../types";

export type SmtpEmailProviderOptions = {
  host: string;
  port: number;
  secure: boolean;
  requireTls?: boolean;
  user?: string;
  password?: string;
  from: string;
  logger?: Logger;
};

export function createSmtpEmailProvider(
  options: SmtpEmailProviderOptions,
): EmailProvider {
  const host = options.host.trim();
  const from = options.from.trim();
  if (!host || !from || /[\r\n]/.test(from)) {
    throw new Error("Konfigurasi SMTP tidak valid.");
  }
  if (Boolean(options.user) !== Boolean(options.password)) {
    throw new Error("SMTP_USER dan SMTP_PASSWORD harus diisi berpasangan.");
  }

  const logger = options.logger ?? createLogger();
  const transporter = nodemailer.createTransport({
    host,
    port: options.port,
    secure: options.secure,
    requireTLS: options.requireTls === true && !options.secure,
    connectionTimeout: 5_000,
    greetingTimeout: 5_000,
    socketTimeout: 10_000,
    ...(options.user && options.password
      ? { auth: { user: options.user, pass: options.password } }
      : {}),
  });

  const fail = (
    input: SendEmailInput,
    errorCode: string,
    retryable: boolean,
  ): EmailSendResult => {
    logger.error("email_send_failed", {
      provider: "smtp",
      template: input.template,
      errorCode,
      retryable,
      recipientEmail: input.to,
    });
    return { status: "failed", errorCode, retryable };
  };

  return {
    name: "smtp",
    async send(input: SendEmailInput): Promise<EmailSendResult> {
      const rendered = renderEmail(input);
      try {
        const info = await transporter.sendMail({
          from,
          to: input.to,
          subject: rendered.subject,
          text: rendered.text,
          html: rendered.html,
          headers: { "Idempotency-Key": input.idempotencyKey },
        });
        return {
          status: "sent",
          providerMessageId:
            typeof info.messageId === "string" ? info.messageId : undefined,
        };
      } catch (error) {
        const mapped = classifySmtpError(error);
        return fail(input, mapped.errorCode, mapped.retryable);
      }
    },
  };
}

function classifySmtpError(error: unknown): {
  errorCode: string;
  retryable: boolean;
} {
  if (!error || typeof error !== "object") {
    return { errorCode: "SMTP_SEND_FAILED", retryable: true };
  }
  const record = error as Record<string, unknown>;
  const code = typeof record.code === "string" ? record.code : "";
  const responseCode =
    typeof record.responseCode === "number" ? record.responseCode : undefined;

  if (code === "EAUTH") {
    return { errorCode: "SMTP_AUTH_FAILED", retryable: false };
  }
  if (responseCode !== undefined && responseCode >= 500) {
    return { errorCode: "SMTP_PERMANENT_FAILURE", retryable: false };
  }
  if (responseCode !== undefined && responseCode >= 400) {
    return { errorCode: "SMTP_TEMPORARY_FAILURE", retryable: true };
  }
  if (
    [
      "ETIMEDOUT",
      "ECONNECTION",
      "ESOCKET",
      "ECONNRESET",
      "EAI_AGAIN",
      "EDNS",
    ].includes(code)
  ) {
    return { errorCode: "SMTP_CONNECTION_FAILED", retryable: true };
  }
  return { errorCode: "SMTP_SEND_FAILED", retryable: true };
}
