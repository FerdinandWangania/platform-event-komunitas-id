import { hashEmailForLog } from "@/lib/crypto";

/**
 * Redaksi terpusat untuk log dan pemeriksaan audit.
 * Nama field dinormalisasi per kata, jadi ticketToken, APIKey,
 * dan api_key ikut tertangkap. Field non-rahasia seperti
 * tokenCount dan ticketType tetap terlihat.
 */

export const REDACTED = "[disembunyikan]";
export const TRUNCATED_MARK = "…[dipotong]";
const MAX_DEPTH = 8;
const MAX_TEXT_LENGTH = 4000;

const SENSITIVE_PARTS = new Set([
  "token",
  "secret",
  "password",
  "passwd",
  "pwd",
  "key",
  "signature",
  "sig",
  "code",
  "ticket",
  "cookie",
  "authorization",
  "credential",
  "credentials",
  "email",
  "phone",
  "telepon",
  "whatsapp",
  "session",
  "magic",
  "body",
  "message",
  "payload",
  "nama",
  "name",
]);

const EMAIL_PARTS = new Set(["email"]);

const SAFE_FIELD_NAMES = new Set([
  "tokencount",
  "tickettype",
  "tickettypeid",
  "statuscode",
  "errorcode",
  "eventname",
  "filename",
]);

const EMAIL_IN_TEXT = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

const UUID_IN_TEXT =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/gi;

// Format Indonesia: +62..., 62..., atau 08..., dengan satu spasi/tanda hubung.
const PHONE_IN_TEXT =
  /(?<![0-9A-Za-z])(?:\+62[ -]?|62|0)8(?:[ -]?\d){7,12}\d(?![0-9A-Za-z])/g;

const BEARER_IN_TEXT = /(bearer\s+)[a-z0-9._\-+=\/]+/gi;

const URL_IN_TEXT = /https?:\/\/[^\s"'<>]+/gi;

const PG_URL_IN_TEXT = /postgres(?:ql)?:\/\/[^\s"'<>]+/gi;

const EMBEDDED_JSON =
  /\{(?:[^{}]|\{[^{}]*\})*\}|\[(?:[^\[\]]|\[[^\[\]]*\])*\]/g;

export function fieldParts(name: string): string[] {
  return name
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[^A-Za-z0-9]+/)
    .map((part) => singularize(part.toLowerCase()))
    .filter((part) => part.length > 0);
}

export function isSafeFieldName(name: string): boolean {
  return SAFE_FIELD_NAMES.has(normalizeFieldName(name));
}

export function isSensitiveFieldName(name: string): boolean {
  if (isSafeFieldName(name)) {
    return false;
  }
  return fieldParts(name).some((part) => SENSITIVE_PARTS.has(part));
}

export function isEmailFieldName(name: string): boolean {
  if (isSafeFieldName(name)) {
    return false;
  }
  return fieldParts(name).some((part) => EMAIL_PARTS.has(part));
}

export function textContainsSensitiveData(text: string): boolean {
  return redactText(text) !== text;
}

export function redactValue(value: unknown): unknown {
  return redactUnknown(value, [], 0);
}

export function redactText(text: string): string {
  let output =
    text.length > MAX_TEXT_LENGTH
      ? `${text.slice(0, MAX_TEXT_LENGTH)}${TRUNCATED_MARK}`
      : text;
  output = redactEmbeddedJson(output);
  output = output.replace(PG_URL_IN_TEXT, "[url disembunyikan]");
  output = output.replace(URL_IN_TEXT, (url) => stripUrlQuery(url));
  output = redactEmails(output);
  output = redactPhones(output);
  output = output.replace(BEARER_IN_TEXT, `$1${REDACTED}`);
  output = output.replace(
    /\b((?:tokens?|signatures?|sigs?|codes?|tickets?|passwords?|secrets?|keys?)=)[^&\s]+/gi,
    `$1${REDACTED}`,
  );
  return output;
}

function redactUnknown(
  value: unknown,
  ancestors: object[],
  depth: number,
): unknown {
  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === "string") {
    return redactText(value);
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return value;
  }

  if (typeof value === "bigint") {
    return value.toString();
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? REDACTED : value.toISOString();
  }

  if (typeof value !== "object") {
    return String(value);
  }

  if (depth >= MAX_DEPTH) {
    return "[kedalaman maksimum]";
  }

  if (ancestors.includes(value)) {
    return "[circular]";
  }

  const nextAncestors = [...ancestors, value];

  if (value instanceof Error) {
    return redactError(value, nextAncestors, depth + 1);
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactUnknown(item, nextAncestors, depth + 1));
  }

  const output: Record<string, unknown> = {};
  for (const key of safeKeys(value)) {
    let nested: unknown;
    try {
      nested = (value as Record<string, unknown>)[key];
    } catch {
      output[key] = REDACTED;
      continue;
    }

    if (isEmailFieldName(key) && typeof nested === "string") {
      output.email_hash = safeEmailHash(nested);
      continue;
    }
    if (isSensitiveFieldName(key)) {
      output[key] = REDACTED;
      continue;
    }
    output[key] = redactUnknown(nested, nextAncestors, depth + 1);
  }
  return output;
}

function redactError(
  error: Error,
  ancestors: object[],
  depth: number,
): Record<string, unknown> {
  const output: Record<string, unknown> = {
    name: safeRead(() => error.name, "Error"),
    message: redactText(safeRead(() => error.message, "")),
  };
  const stack = safeRead(() => error.stack, undefined);
  if (stack) {
    output.stack = redactText(stack);
  }
  const cause = safeRead(() => error.cause, undefined);
  if (cause !== undefined) {
    output.cause = redactUnknown(cause, ancestors, depth);
  }
  return output;
}

function redactEmbeddedJson(text: string): string {
  return text.replace(EMBEDDED_JSON, (candidate) => {
    try {
      const parsed = JSON.parse(candidate) as unknown;
      return JSON.stringify(redactUnknown(parsed, [], 0));
    } catch {
      return candidate;
    }
  });
}

function redactEmails(text: string): string {
  if (!text.includes("@")) {
    return text;
  }
  return text.replace(EMAIL_IN_TEXT, "[email disembunyikan]");
}

function redactPhones(text: string): string {
  const held: string[] = [];
  const masked = text.replace(UUID_IN_TEXT, (uuid) => {
    held.push(uuid);
    return `__UUID_${held.length - 1}__`;
  });
  const redacted = masked.replace(PHONE_IN_TEXT, "[telepon disembunyikan]");
  return redacted.replace(/__UUID_(\d+)__/g, (_match, index: string) => {
    return held[Number(index)] ?? "";
  });
}

function stripUrlQuery(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.search = "";
    parsed.hash = "";
    return parsed.toString();
  } catch {
    return url.split("?")[0] ?? url;
  }
}

function normalizeFieldName(name: string): string {
  return name.replace(/[^A-Za-z0-9]/g, "").toLowerCase();
}

function singularize(part: string): string {
  if (part.endsWith("s") && SENSITIVE_PARTS.has(part.slice(0, -1))) {
    return part.slice(0, -1);
  }
  return part;
}

function safeEmailHash(email: string): string {
  try {
    return hashEmailForLog(email);
  } catch {
    return REDACTED;
  }
}

function safeKeys(value: object): string[] {
  try {
    return Object.keys(value);
  } catch {
    return [];
  }
}

function safeRead<T>(reader: () => T, fallback: T): T {
  try {
    return reader();
  } catch {
    return fallback;
  }
}
