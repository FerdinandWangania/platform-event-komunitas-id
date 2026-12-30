import { JobValidationError } from "./errors";

const TYPE_PATTERN = /^[a-z][a-z0-9_.-]{0,63}$/;
const DEDUPE_KEY_PATTERN = /^[A-Za-z0-9][A-Za-z0-9:._-]{0,199}$/;
const MAX_PAYLOAD_BYTES = 16_384;

export function validateJobType(type: unknown): string {
  if (typeof type !== "string" || !TYPE_PATTERN.test(type)) {
    throw new JobValidationError("Tipe job tidak valid.");
  }
  return type;
}

export function validateDedupeKey(
  dedupeKey: unknown,
): string | null | undefined {
  if (dedupeKey === undefined || dedupeKey === null) {
    return dedupeKey;
  }
  if (typeof dedupeKey !== "string" || !DEDUPE_KEY_PATTERN.test(dedupeKey)) {
    throw new JobValidationError("Dedupe key job tidak valid.");
  }
  return dedupeKey;
}

export function validatePayload(payload: unknown): Record<string, unknown> {
  if (
    !payload ||
    typeof payload !== "object" ||
    Array.isArray(payload) ||
    Object.getPrototypeOf(payload) !== Object.prototype
  ) {
    throw new JobValidationError("Payload job harus berupa objek biasa.");
  }
  let serialized: string;
  try {
    serialized = JSON.stringify(payload);
  } catch {
    throw new JobValidationError("Payload job tidak dapat diserialisasi.");
  }
  if (
    typeof serialized !== "string" ||
    Buffer.byteLength(serialized, "utf8") > MAX_PAYLOAD_BYTES
  ) {
    throw new JobValidationError("Payload job terlalu besar.");
  }
  return JSON.parse(serialized) as Record<string, unknown>;
}

export function validateIdentifier(
  value: unknown,
  label: string,
  maxLength = 200,
): string {
  if (
    typeof value !== "string" ||
    value.trim().length === 0 ||
    value.length > maxLength
  ) {
    throw new JobValidationError(`${label} tidak valid.`);
  }
  return value.trim();
}

export function validatePositiveInteger(
  value: unknown,
  fallback: number,
  max: number,
): number {
  if (value === undefined) {
    return fallback;
  }
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > max
  ) {
    throw new JobValidationError("Angka konfigurasi job tidak valid.");
  }
  return value;
}
