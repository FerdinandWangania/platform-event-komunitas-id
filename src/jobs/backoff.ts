export const DEFAULT_BACKOFF_BASE_MS = 30_000;
export const DEFAULT_BACKOFF_MAX_MS = 3_600_000;

export type BackoffOptions = {
  baseMs?: number;
  maxMs?: number;
  random?: () => number;
};

/**
 * Backoff ARD 8.1: min(base x 2^attempts, max) + jitter.
 * Jitter berada pada rentang 0 sampai baseMs - 1 milidetik.
 */
export function computeBackoffMs(
  attempt: number,
  options: BackoffOptions = {},
): number {
  if (!Number.isInteger(attempt) || attempt < 1) {
    throw new RangeError("Nomor percobaan job harus bilangan bulat >= 1.");
  }
  const baseMs = options.baseMs ?? DEFAULT_BACKOFF_BASE_MS;
  const maxMs = options.maxMs ?? DEFAULT_BACKOFF_MAX_MS;
  const random = options.random ?? Math.random;
  if (!Number.isFinite(baseMs) || baseMs <= 0) {
    throw new RangeError("baseMs harus lebih dari 0.");
  }
  if (!Number.isFinite(maxMs) || maxMs < baseMs) {
    throw new RangeError("maxMs harus lebih besar atau sama dengan baseMs.");
  }

  const exponent = Math.min(attempt, 30);
  const exponential = Math.min(baseMs * 2 ** exponent, maxMs);
  const sample = random();
  const normalized = Number.isFinite(sample)
    ? Math.min(Math.max(sample, 0), 0.999999)
    : 0;
  const jitter = Math.floor(normalized * baseMs);
  return exponential + jitter;
}
