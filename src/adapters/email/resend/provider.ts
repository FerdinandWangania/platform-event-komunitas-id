import { createLogger, type Logger } from "@/lib/logger";
import { renderEmail } from "../templates";
import type { EmailProvider, EmailSendResult, SendEmailInput } from "../types";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const DEFAULT_TIMEOUT_MS = 10_000;

export type ResendEmailProviderOptions = {
  apiKey: string;
  from: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  logger?: Logger;
};

export function createResendEmailProvider(
  options: ResendEmailProviderOptions,
): EmailProvider {
  const apiKey = options.apiKey.trim();
  const from = options.from.trim();
  if (!apiKey) {
    throw new Error("RESEND_API_KEY wajib diisi untuk provider Resend.");
  }
  if (!from || /[\r\n]/.test(from)) {
    throw new Error("EMAIL_FROM tidak valid untuk provider Resend.");
  }

  const logger = options.logger ?? createLogger();
  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  const fail = (
    input: SendEmailInput,
    errorCode: string,
    retryable: boolean,
  ): EmailSendResult => {
    logger.error("email_send_failed", {
      provider: "resend",
      template: input.template,
      errorCode,
      retryable,
      recipientEmail: input.to,
    });
    return { status: "failed", errorCode, retryable };
  };

  return {
    name: "resend",
    async send(input: SendEmailInput): Promise<EmailSendResult> {
      const rendered = renderEmail(input);
      let response: Response;

      try {
        response = await fetchImpl(RESEND_ENDPOINT, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
            "Idempotency-Key": input.idempotencyKey,
          },
          body: JSON.stringify({
            from,
            to: [input.to],
            subject: rendered.subject,
            html: rendered.html,
            text: rendered.text,
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (error) {
        const timedOut =
          error instanceof Error &&
          (error.name === "TimeoutError" || error.name === "AbortError");
        return fail(
          input,
          timedOut ? "EMAIL_PROVIDER_TIMEOUT" : "EMAIL_PROVIDER_UNAVAILABLE",
          true,
        );
      }

      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        payload = undefined;
      }

      if (response.ok) {
        return {
          status: "sent",
          providerMessageId: readString(payload, "id"),
        };
      }

      if (response.status === 429) {
        const providerErrorName = readString(payload, "name")?.toLowerCase();
        const isDailyLimit =
          providerErrorName?.includes("daily") === true ||
          providerErrorName?.includes("quota") === true;
        return isDailyLimit
          ? fail(input, "EMAIL_DAILY_LIMIT", false)
          : fail(input, "EMAIL_RATE_LIMITED", true);
      }
      if (response.status === 401 || response.status === 403) {
        return fail(input, "RESEND_AUTH_FAILED", false);
      }
      if (response.status >= 500) {
        return fail(input, "RESEND_SERVER_ERROR", true);
      }
      return fail(input, "RESEND_REQUEST_REJECTED", false);
    },
  };
}

function readString(value: unknown, key: string): string | undefined {
  if (!value || typeof value !== "object" || !(key in value)) {
    return undefined;
  }
  const result = (value as Record<string, unknown>)[key];
  return typeof result === "string" ? result : undefined;
}
