import { hashEmailForLog, hashValueForLog } from "@/lib/crypto";

/**
 * Redaksi terpusat untuk log dan pemeriksaan audit.
 * Nama field dinormalisasi per kata. Field diagnostik hanya lolos
 * jika nilainya berbentuk aman.
 */

export const REDACTED = "[disembunyikan]";
export const TRUNCATED_MARK = "…[dipotong]";
const MAX_DEPTH = 8;
const MAX_TEXT_LENGTH = 4000;
const MAX_INPUT_LENGTH = 64_000;
const MAX_COLLECTION = 100;

const SENSITIVE_PARTS = new Set([
  "token",
  "secret",
  "password",
  "passwd",
  "pwd",
  "passcode",
  "otp",
  "pin",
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

const EMAIL_IN_TEXT =
  /(?<![A-Z0-9._%+-])[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;

const REDACTION_MARKERS = [
  REDACTED,
  "[email disembunyikan]",
  "[telepon disembunyikan]",
  "[url disembunyikan]",
  "[circular]",
  "[kedalaman maksimum]",
  TRUNCATED_MARK,
];

const UUID_IN_TEXT =
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/gi;

const PHONE_IN_TEXT =
  /(?<![0-9A-Za-z])(?:\+62[ -]?|62|0)8(?:[ -]?\d){7,12}\d(?![0-9A-Za-z])/g;

const AUTH_SCHEME_IN_TEXT = /\b((?:bearer|basic)\s+)[a-z0-9._\-+=\/]+/gi;

const URL_IN_TEXT = /(?<![a-z0-9+.-])[a-z][a-z0-9+.-]{0,32}:\/\/[^\s"'<>]+/gi;

const PG_URL_IN_TEXT = /postgres(?:ql)?(?::\/\/|%3A%2F%2F)[^\s"'<>]+/gi;

const EMBEDDED_JSON =
  /\{(?:[^{}]|\{[^{}]*\})*\}|\[(?:[^\[\]]|\[[^\[\]]*\])*\]/g;

const HEADER_SECRET_LINE =
  /(^|[\r\n\s])((?:cookie|set-cookie)\s*:\s*)[^\r\n]*/gi;

const FREE_TEXT_SECRET_PARTS = new Set([
  "password",
  "passwd",
  "pwd",
  "passcode",
  "otp",
  "pin",
  "cookie",
  "token",
  "secret",
  "signature",
  "sig",
  "credential",
  "credentials",
  "session",
  "sid",
  "ticket",
  "authorization",
]);

const SAFE_AUTHORIZATION_VALUES = new Set(["denied", "failed"]);

const SAFE_STATUS_CODE = /^\d{3}$/;
const SAFE_COUNTRY_CODE = /^[A-Za-z]{2}$/;
const SAFE_FREE_ERROR_CODE = /^[A-Z][A-Z0-9_]{1,63}$/;
const SAFE_SQLSTATE = /^[0-9A-Z]{5}$/;
const AWS_ACCESS_KEY_ID = /^(?:AKIA|ASIA)[A-Z0-9]{16}$/;
const AWS_ACCESS_KEY_IN_TEXT =
  /(?<![A-Z0-9])(?:AKIA|ASIA)[A-Z0-9]{16}(?![A-Z0-9])/g;
const SECRET_VALUE_PARTS = new Set(["token", "secret", "password", "key"]);

const SAFE_CODE = /^[A-Za-z0-9_.-]{1,32}$/;
const SAFE_ERROR_CODE = /^[A-Z][A-Z0-9_]{1,63}$/;
const SAFE_FILE_NAME = /^[A-Za-z0-9._-]{1,64}$/;
const SAFE_EVENT_NAME = /^[\p{L}\p{N} .,'-]{1,80}$/u;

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
  return redactSensitiveText(text) !== text;
}

export function redactValue(
  value: unknown,
  options: { truncate?: boolean } = {},
): unknown {
  return redactUnknown(value, [], 0, options.truncate !== false);
}

export function redactText(text: string): string {
  if (text.length > MAX_INPUT_LENGTH) {
    return `[teks terlalu panjang: ${text.length} karakter]`;
  }
  return truncateLoggedText(redactSensitiveText(text));
}

export function isSafeDiagnosticValue(name: string, value: unknown): boolean {
  const normalized = normalizeFieldName(name);
  if (!SAFE_FIELD_NAMES.has(normalized)) {
    return false;
  }

  if (normalized === "tokencount" || normalized === "statuscode") {
    return typeof value === "number" && Number.isFinite(value);
  }
  if (normalized === "errorcode") {
    return (
      (typeof value === "number" && Number.isFinite(value)) ||
      (typeof value === "string" && isSafeErrorCodeValue(value))
    );
  }
  if (normalized === "tickettype" || normalized === "tickettypeid") {
    return typeof value === "string" && SAFE_CODE.test(value);
  }
  if (normalized === "filename") {
    return typeof value === "string" && SAFE_FILE_NAME.test(value);
  }
  if (normalized === "eventname") {
    return typeof value === "string" && SAFE_EVENT_NAME.test(value);
  }
  return false;
}

function redactSensitiveText(text: string): string {
  let output = decodePercentEncodedUrls(text);
  output = redactEmbeddedJson(output);
  output = output.replace(PG_URL_IN_TEXT, "[url disembunyikan]");
  output = output.replace(URL_IN_TEXT, (url) => stripUrlQuery(url));
  output = redactEmails(output);
  output = redactPhones(output);
  output = redactJwts(output);
  output = output.replace(AWS_ACCESS_KEY_IN_TEXT, REDACTED);
  output = output.replace(AUTH_SCHEME_IN_TEXT, `$1${REDACTED}`);
  output = output.replace(
    HEADER_SECRET_LINE,
    (_match, lead: string, prefix: string) => `${lead}${prefix}${REDACTED}`,
  );
  output = redactSecretAssignments(output);
  return output;
}

function truncateLoggedText(text: string): string {
  if (text.length <= MAX_TEXT_LENGTH) {
    return text;
  }

  let cut = dropTrailingFragment(text.slice(0, MAX_TEXT_LENGTH));
  cut = avoidCuttingMarker(text, cut);
  return `${cut}${TRUNCATED_MARK}`;
}

function dropTrailingFragment(cut: string): string {
  const boundary = Math.max(
    cut.lastIndexOf(" "),
    cut.lastIndexOf("\n"),
    cut.lastIndexOf("\t"),
  );
  if (boundary > 0) {
    return cut.slice(0, boundary);
  }
  return cut;
}

function avoidCuttingMarker(full: string, cut: string): string {
  for (const marker of REDACTION_MARKERS) {
    const start = full.lastIndexOf(marker);
    if (
      start >= 0 &&
      start < cut.length &&
      start + marker.length > cut.length
    ) {
      return full.slice(0, start).trimEnd();
    }
  }
  const open = cut.lastIndexOf("[");
  if (open >= 0 && !cut.slice(open).includes("]")) {
    return cut.slice(0, open).trimEnd();
  }
  return cut;
}

function redactUnknown(
  value: unknown,
  ancestors: object[],
  depth: number,
  truncate: boolean,
): unknown {
  if (value === null || value === undefined) {
    return value;
  }

  if (typeof value === "string") {
    return truncate ? redactText(value) : redactSensitiveText(value);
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

  if (typeof Buffer !== "undefined" && Buffer.isBuffer(value)) {
    return { type: "Buffer", length: value.length };
  }

  if (value instanceof Uint8Array) {
    return { type: "Uint8Array", length: value.length };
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
    return redactError(value, nextAncestors, depth + 1, truncate);
  }

  if (Array.isArray(value)) {
    const limit = truncate ? MAX_COLLECTION : value.length;
    const visible = value
      .slice(0, limit)
      .map((item) => redactUnknown(item, nextAncestors, depth + 1, truncate));
    if (truncate && value.length > MAX_COLLECTION) {
      visible.push(`[+${value.length - MAX_COLLECTION} lagi]`);
    }
    return visible;
  }

  const output: Record<string, unknown> = {};
  const keys = safeKeys(value);
  const visibleKeys = truncate ? keys.slice(0, MAX_COLLECTION) : keys;
  for (const key of visibleKeys) {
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
    if (isSafeFieldName(key)) {
      output[key] = sanitizeDiagnosticValue(key, nested);
      continue;
    }
    if (isSensitiveFieldName(key)) {
      output[key] = REDACTED;
      continue;
    }
    output[key] = redactUnknown(nested, nextAncestors, depth + 1, truncate);
  }
  if (truncate && keys.length > MAX_COLLECTION) {
    output["[+lainnya]"] = `[+${keys.length - MAX_COLLECTION} lagi]`;
  }
  return output;
}

function sanitizeDiagnosticValue(name: string, value: unknown): unknown {
  const normalized = normalizeFieldName(name);
  if (typeof value === "string") {
    const scanned = redactText(value);
    const sensitive = scanned !== value || textContainsSensitiveData(value);
    if (sensitive || !isSafeDiagnosticValue(name, value)) {
      if (normalized === "filename" || normalized === "eventname") {
        return safeValueHash(value);
      }
      return REDACTED;
    }
    return scanned;
  }
  if (isSafeDiagnosticValue(name, value)) {
    return value;
  }
  return REDACTED;
}

function safeValueHash(value: string): string {
  try {
    return hashValueForLog(value);
  } catch {
    return REDACTED;
  }
}

function redactError(
  error: Error,
  ancestors: object[],
  depth: number,
  truncate: boolean,
): Record<string, unknown> {
  const redact = truncate
    ? redactText
    : (value: string) => redactSensitiveText(value);
  const output: Record<string, unknown> = {
    name: safeRead(() => error.name, "Error"),
    message: redact(safeRead(() => error.message, "")),
  };
  const stack = safeRead(() => error.stack, undefined);
  if (stack) {
    output.stack = redact(stack);
  }
  const cause = safeRead(() => error.cause, undefined);
  if (cause !== undefined) {
    output.cause = redactUnknown(cause, ancestors, depth, truncate);
  }
  return output;
}

function redactEmbeddedJson(text: string): string {
  return text.replace(EMBEDDED_JSON, (candidate) => {
    try {
      const parsed = JSON.parse(candidate) as unknown;
      return JSON.stringify(redactUnknown(parsed, [], 0, false));
    } catch {
      return candidate;
    }
  });
}

function redactSecretAssignments(text: string): string {
  let output = "";
  let index = 0;
  while (index < text.length) {
    const keyStart = findKeyStart(text, index);
    if (keyStart < 0) {
      output += text.slice(index);
      break;
    }
    const keyEnd = readKeyEnd(text, keyStart);
    let cursor = keyEnd;
    while (isHorizontalSpace(text[cursor] ?? "")) {
      cursor += 1;
    }
    const separator = text[cursor];
    if (separator !== ":" && separator !== "=") {
      output += text.slice(index, keyEnd);
      index = keyEnd;
      continue;
    }
    const key = text.slice(keyStart, keyEnd);
    cursor += 1;
    cursor = skipValueLead(text, cursor);
    if (!isFreeTextSecretKey(key)) {
      output += text.slice(index, cursor);
      index = cursor;
      continue;
    }
    const valueEnd = readSecretValueEnd(text, cursor, key);
    if (valueEnd <= cursor) {
      output += text.slice(index, cursor);
      index = cursor;
      continue;
    }
    if (isSafeDiagnosticAssignment(key, text.slice(cursor, valueEnd))) {
      output += text.slice(index, valueEnd);
      index = valueEnd;
      continue;
    }
    output += text.slice(index, cursor) + REDACTED;
    index = valueEnd;
  }
  return output;
}

function findKeyStart(text: string, from: number): number {
  for (let index = from; index < text.length; index += 1) {
    const char = text[index] ?? "";
    if (!isKeyChar(char)) {
      continue;
    }
    const previous = index === 0 ? "" : (text[index - 1] ?? "");
    if (previous && isKeyChar(previous)) {
      continue;
    }
    return index;
  }
  return -1;
}

function readKeyEnd(text: string, start: number): number {
  let cursor = start;
  while (cursor < text.length && isKeyChar(text[cursor] ?? "")) {
    cursor += 1;
  }
  return cursor;
}

function isKeyChar(char: string): boolean {
  return /[A-Za-z0-9_-]/.test(char);
}

function isHorizontalSpace(char: string): boolean {
  return char === " " || char === "\t";
}

function skipValueLead(text: string, start: number): number {
  let cursor = start;
  while (cursor < text.length) {
    const char = text[cursor] ?? "";
    if (char === " " || char === "\t" || char === "\n" || char === "\r") {
      cursor += 1;
      continue;
    }
    break;
  }
  return cursor;
}

function isFreeTextSecretKey(key: string): boolean {
  const parts = fieldParts(key);
  if (parts.some((part) => FREE_TEXT_SECRET_PARTS.has(part))) {
    return true;
  }
  const last = parts[parts.length - 1];
  if (last === "code" || last === "key") {
    return true;
  }
  const normalized = normalizeFieldName(key);
  return (
    normalized.includes("apikey") ||
    normalized.includes("accesstoken") ||
    normalized.includes("refreshtoken")
  );
}

function isSafeErrorCodeValue(value: string): boolean {
  if (AWS_ACCESS_KEY_ID.test(value)) {
    return false;
  }
  if (SAFE_SQLSTATE.test(value)) {
    return true;
  }
  if (!SAFE_FREE_ERROR_CODE.test(value) && !SAFE_ERROR_CODE.test(value)) {
    return false;
  }
  return !fieldParts(value).some((part) => SECRET_VALUE_PARTS.has(part));
}

function isSafeDiagnosticAssignment(key: string, rawValue: string): boolean {
  const normalized = normalizeFieldName(key);
  const value = rawValue.trim();
  if (normalized === "statuscode") {
    return SAFE_STATUS_CODE.test(value);
  }
  if (normalized === "countrycode") {
    return SAFE_COUNTRY_CODE.test(value);
  }
  if (normalized === "errorcode") {
    return isSafeErrorCodeValue(value);
  }
  return false;
}

function readSecretValueEnd(text: string, start: number, key: string): number {
  const parts = fieldParts(key);
  if (parts.includes("authorization") || parts.includes("cookie")) {
    const lineEnd = endOfLine(text, start);
    if (
      parts.includes("authorization") &&
      isSafeAuthorizationLine(text.slice(start, lineEnd))
    ) {
      return start;
    }
    return lineEnd;
  }

  const quote = text[start];
  if (quote === '"' || quote === "'") {
    for (let index = start + 1; index < text.length; index += 1) {
      const char = text[index] ?? "";
      if (char === "\n" || char === "\r") {
        return index;
      }
      if (char === quote && text[index - 1] !== "\\") {
        return index + 1;
      }
    }
    return text.length;
  }

  let cursor = start;
  while (cursor < text.length) {
    const char = text[cursor] ?? "";
    if (
      char === " " ||
      char === "\t" ||
      char === "\n" ||
      char === "\r" ||
      char === "," ||
      char === ";" ||
      char === ")"
    ) {
      break;
    }
    cursor += 1;
  }

  return cursor;
}

function isSafeAuthorizationLine(raw: string): boolean {
  const value = raw.trim();
  const unquoted =
    (value.startsWith('"') && value.endsWith('"') && value.length >= 2) ||
    (value.startsWith("'") && value.endsWith("'") && value.length >= 2)
      ? value.slice(1, -1)
      : value;
  if (unquoted.includes('"') || unquoted.includes("'")) {
    return false;
  }
  return SAFE_AUTHORIZATION_VALUES.has(unquoted.trim().toLowerCase());
}

function endOfLine(text: string, start: number): number {
  let cursor = start;
  while (cursor < text.length) {
    const char = text[cursor] ?? "";
    if (char === "\n" || char === "\r") {
      break;
    }
    cursor += 1;
  }
  return cursor;
}

function redactJwts(text: string): string {
  let output = "";
  let index = 0;
  while (index < text.length) {
    const start = text.indexOf("eyJ", index);
    if (start < 0) {
      output += text.slice(index);
      break;
    }
    const previous = start === 0 ? "" : (text[start - 1] ?? "");
    if (/[A-Za-z0-9_-]/.test(previous)) {
      output += text.slice(index, start + 3);
      index = start + 3;
      continue;
    }
    const end = readJwtEnd(text, start);
    if (end > start) {
      output += text.slice(index, start) + REDACTED;
      index = end;
      continue;
    }
    output += text.slice(index, start + 3);
    index = start + 3;
  }
  return output;
}

function readJwtEnd(text: string, start: number): number {
  let cursor = start;
  for (let part = 0; part < 3; part += 1) {
    const segmentStart = cursor;
    while (cursor < text.length && isJwtChar(text[cursor] ?? "")) {
      cursor += 1;
    }
    if (cursor === segmentStart) {
      return -1;
    }
    if (part < 2) {
      if (text[cursor] !== ".") {
        return -1;
      }
      cursor += 1;
    }
  }
  const next = text[cursor] ?? "";
  if (next && isJwtChar(next)) {
    return -1;
  }
  return cursor;
}

function isJwtChar(char: string): boolean {
  return /[A-Za-z0-9_-]/.test(char);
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
    if (parsed.username || parsed.password) {
      return "[url disembunyikan]";
    }
    parsed.search = "";
    parsed.hash = "";
    return parsed.toString();
  } catch {
    return url.split("?")[0] ?? url;
  }
}

function decodePercentEncodedUrls(text: string): string {
  if (!/%3A%2F%2F/i.test(text)) {
    return text;
  }
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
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
