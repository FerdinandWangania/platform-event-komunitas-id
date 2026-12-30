import { createLogger, type Logger } from "@/lib/logger";
import { redactText } from "@/lib/redact";
import { renderEmail } from "../templates";
import type {
  EmailProvider,
  EmailSendResult,
  SendEmailInput,
  SimulatedEmailRecord,
} from "../types";

export type SimulatedEmailProviderOptions = {
  appEnv: "local" | "test" | "demo" | "selfhost";
  showLinks?: boolean;
  onRecord?: (record: SimulatedEmailRecord) => void | Promise<void>;
  logger?: Logger;
};

export function createSimulatedEmailProvider(
  options: SimulatedEmailProviderOptions,
): EmailProvider {
  const logger = options.logger ?? createLogger();
  const linksVisible =
    options.appEnv === "local" ||
    (options.appEnv === "demo" && options.showLinks === true);

  return {
    name: "simulated",
    async send(input: SendEmailInput): Promise<EmailSendResult> {
      const rendered = renderEmail(input);
      const recipientMasked = maskEmailRecipient(input.to);

      const record: SimulatedEmailRecord = linksVisible
        ? {
            provider: "simulated",
            template: input.template,
            idempotencyKey: input.idempotencyKey,
            recipientMasked,
            subject: rendered.subject,
            text: rendered.text,
            html: rendered.html,
            linksVisible: true,
          }
        : {
            provider: "simulated",
            template: input.template,
            idempotencyKey: input.idempotencyKey,
            recipientMasked,
            subject: redactText(maskLinksInText(rendered.subject)),
            text: redactText(maskLinksInText(rendered.text)),
            html: redactText(maskLinksInHtml(rendered.html)),
            linksVisible: false,
          };

      logger.info("email_simulated", {
        template: record.template,
        recipientMasked: record.recipientMasked,
        linksVisible: record.linksVisible,
      });

      if (options.onRecord) {
        try {
          await options.onRecord(record);
        } catch (error) {
          logger.error("email_simulation_record_failed", {
            template: input.template,
            error,
          });
        }
      }

      return { status: "simulated" };
    },
  };
}

export function maskEmailRecipient(email: string): string {
  const normalized = email.trim();
  const at = normalized.lastIndexOf("@");
  if (at <= 0 || at === normalized.length - 1) {
    return "***";
  }
  const local = Array.from(normalized.slice(0, at));
  const domainParts = normalized.slice(at + 1).split(".");
  const host = Array.from(domainParts[0] ?? "");
  const tld = domainParts.length > 1 ? domainParts.at(-1) : undefined;
  const maskedHost = `${host[0] ?? "*"}***${tld ? `.${tld}` : ""}`;
  return `${local[0] ?? "*"}***@${maskedHost}`;
}

export function maskLinksInText(text: string): string {
  return text.replace(/https?:\/\/[^\s<>"']+/gi, "[tautan disembunyikan]");
}

export function maskLinksInHtml(html: string): string {
  return html
    .replace(/\b(href|src)=["']https?:\/\/[^"']*["']/gi, '$1="#"')
    .replace(/https?:\/\/[^\s<>"']+/gi, "[tautan disembunyikan]");
}
