import { redactText } from "@/lib/redact";

export class JobValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JobValidationError";
  }
}

/**
 * Error permanen: runner langsung memindahkan job ke `dead` tanpa retry.
 * Error lain dianggap sementara dan di-retry dengan backoff.
 */
export class JobPermanentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JobPermanentError";
  }
}

const MAX_ERROR_LENGTH = 1000;

export function sanitizeJobError(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "Job gagal.";
  const normalized = raw.replace(/\s+/g, " ").trim() || "Job gagal.";
  const redacted = redactText(normalized).replace(/\s+/g, " ").trim();
  return (redacted || "Job gagal.").slice(0, MAX_ERROR_LENGTH);
}
