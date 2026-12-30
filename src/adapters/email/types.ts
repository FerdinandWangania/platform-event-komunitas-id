export const EMAIL_PROVIDERS = ["resend", "smtp", "simulated"] as const;
export type EmailProviderName = (typeof EMAIL_PROVIDERS)[number];

export const EMAIL_TEMPLATES = [
  "magic_link",
  "step_up",
  "invitation",
  "ticket_confirmation",
  "ticket_resend",
  "online_event_reminder",
  "event_updated",
  "event_cancelled",
] as const;
export type EmailTemplate = (typeof EMAIL_TEMPLATES)[number];

export type EmailVariables = Record<string, string>;

export type SendEmailInput = {
  to: string;
  template: EmailTemplate;
  variables: EmailVariables;
  idempotencyKey: string;
};

export type EmailSendResult = {
  providerMessageId?: string;
  status: "sent" | "simulated" | "failed";
  retryable?: boolean;
  errorCode?: string;
};

export interface EmailProvider {
  readonly name: EmailProviderName;
  send(input: SendEmailInput): Promise<EmailSendResult>;
}

/**
 * Catatan pesan yang dibuat provider simulasi. Data penerima selalu
 * disamarkan; isi bertautan hanya berisi tautan asli jika pratinjau
 * diizinkan oleh konfigurasi lingkungan.
 */
export type SimulatedEmailRecord = {
  provider: "simulated";
  template: EmailTemplate;
  idempotencyKey: string;
  recipientMasked: string;
  subject: string;
  text: string;
  html: string;
  linksVisible: boolean;
};

export class EmailValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EmailValidationError";
  }
}
