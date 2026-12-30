import { isLocalSmtpHost, loadEnv, type AppEnv } from "@/lib/env";
import type { Logger } from "@/lib/logger";
import { createResendEmailProvider } from "./resend/provider";
import { createSimulatedEmailProvider } from "./simulated/provider";
import { createSmtpEmailProvider } from "./smtp/provider";
import type {
  EmailProvider,
  EmailProviderName,
  SimulatedEmailRecord,
} from "./types";

export const DEFAULT_EMAIL_FROM =
  "Platform Event Komunitas <no-reply@platform-event.local>";

export type EmailProviderConfig = {
  provider: EmailProviderName;
  appEnv: AppEnv["APP_ENV"];
  emailFrom: string;
  resendApiKey?: string;
  smtp: {
    host: string;
    port: number;
    secure: boolean;
    requireTls: boolean;
    user?: string;
    password?: string;
  };
  allowSimulatedLinkPreview: boolean;
};

export type CreateEmailProviderOptions = {
  logger?: Logger;
  fetchImpl?: typeof fetch;
  onSimulatedRecord?: (record: SimulatedEmailRecord) => void | Promise<void>;
};

export function resolveEmailProviderConfig(env: AppEnv): EmailProviderConfig {
  return {
    provider: env.EMAIL_PROVIDER,
    appEnv: env.APP_ENV,
    emailFrom: env.EMAIL_FROM ?? DEFAULT_EMAIL_FROM,
    resendApiKey: env.RESEND_API_KEY,
    smtp: {
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      requireTls: !isLocalSmtpHost(env.SMTP_HOST) && !env.SMTP_SECURE,
      user: env.SMTP_USER,
      password: env.SMTP_PASSWORD,
    },
    allowSimulatedLinkPreview:
      env.APP_ENV === "local" ||
      (env.APP_ENV === "demo" && env.EMAIL_SIMULATION_SHOW_LINKS),
  };
}

export function createEmailProviderFromConfig(
  config: EmailProviderConfig,
  options: CreateEmailProviderOptions = {},
): EmailProvider {
  switch (config.provider) {
    case "resend":
      if (!config.resendApiKey) {
        throw new Error("RESEND_API_KEY wajib untuk provider resend.");
      }
      return createResendEmailProvider({
        apiKey: config.resendApiKey,
        from: config.emailFrom,
        fetchImpl: options.fetchImpl,
        logger: options.logger,
      });
    case "smtp":
      return createSmtpEmailProvider({
        host: config.smtp.host,
        port: config.smtp.port,
        secure: config.smtp.secure,
        requireTls: config.smtp.requireTls,
        user: config.smtp.user,
        password: config.smtp.password,
        from: config.emailFrom,
        logger: options.logger,
      });
    case "simulated":
      return createSimulatedEmailProvider({
        appEnv: config.appEnv,
        showLinks: config.allowSimulatedLinkPreview,
        onRecord: options.onSimulatedRecord,
        logger: options.logger,
      });
  }
}

export function createEmailProviderFromEnv(
  env: AppEnv = loadEnv(),
  options: CreateEmailProviderOptions = {},
): EmailProvider {
  return createEmailProviderFromConfig(
    resolveEmailProviderConfig(env),
    options,
  );
}

export * from "./types";
export { parseSendEmailInput, renderEmail } from "./templates";
export { maskEmailRecipient } from "./simulated/provider";
