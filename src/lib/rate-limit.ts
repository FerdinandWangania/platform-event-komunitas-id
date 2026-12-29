import { hmacSha256Hex, normalizeEmail } from "@/lib/crypto";
import { logger } from "@/lib/logger";
import { getSql } from "@/db/client";

/**
 * Rate limiting bersama berbasis PostgreSQL.
 * Penghitung di tabel `rate_limits` supaya batas tetap berlaku
 * meskipun request dilayani instance yang berbeda.
 *
 * Algoritma: fixed window. Upsert atomik mencegah lost update.
 * Jika database gagal, aksi sensitif ditolak (fail-closed).
 */

type SqlClient = ReturnType<typeof getSql>;

export const RATE_LIMIT_RULES = {
  magic_link_request_email: { limit: 5, windowMs: 15 * 60_000 },
  magic_link_request_ip: { limit: 20, windowMs: 15 * 60_000 },
  magic_link_consume_ip: { limit: 20, windowMs: 15 * 60_000 },
  registration_ip_event: { limit: 10, windowMs: 10 * 60_000 },
  ticket_resend_email: { limit: 3, windowMs: 15 * 60_000 },
  ticket_resend_ip: { limit: 10, windowMs: 15 * 60_000 },
  demo_login_ip: { limit: 20, windowMs: 10 * 60_000 },
  check_in_session: { limit: 120, windowMs: 60_000 },
} as const;

export type RateLimitRuleName = keyof typeof RATE_LIMIT_RULES;

export type RateLimitKeyParts = {
  email?: string;
  ip?: string;
  eventId?: string;
  sessionId?: string;
};

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
  hitCount: number;
};

export type RateLimiter = {
  consume(
    rule: RateLimitRuleName,
    parts: RateLimitKeyParts,
  ): Promise<RateLimitResult>;
};

export function createRateLimiter(
  options: {
    sql?: SqlClient;
    pepper?: string;
  } = {},
): RateLimiter {
  const sql = options.sql ?? getSql();
  const pepper = options.pepper ?? readPepper();

  return {
    async consume(rule, parts) {
      const config = RATE_LIMIT_RULES[rule];
      const keyHash = hashRateLimitKey(rule, parts, pepper);
      const windowSec = Math.floor(config.windowMs / 1000);

      try {
        const rows = await sql<{ hit_count: number; expires_at: Date }[]>`
          insert into rate_limits (
            key_hash, window_started_at, hit_count, expires_at
          )
          values (
            ${keyHash},
            to_timestamp(
              floor(extract(epoch from now()) / ${windowSec}) * ${windowSec}
            ),
            1,
            to_timestamp(
              floor(extract(epoch from now()) / ${windowSec}) * ${windowSec}
            ) + (${windowSec} * interval '1 second')
          )
          on conflict (key_hash, window_started_at)
          do update set hit_count = rate_limits.hit_count + 1
          returning hit_count, expires_at
        `;

        const hitCount = Number(rows[0]?.hit_count ?? config.limit + 1);
        const expiresAt = rows[0]?.expires_at ?? new Date();
        const allowed = hitCount <= config.limit;
        const retryAfterSec = Math.max(
          1,
          Math.ceil((expiresAt.getTime() - Date.now()) / 1000),
        );

        return {
          allowed,
          remaining: Math.max(0, config.limit - hitCount),
          retryAfterSec,
          hitCount,
        };
      } catch (error) {
        logger.error("rate_limit_store_failed", {
          rule,
          error,
        });
        return {
          allowed: false,
          remaining: 0,
          retryAfterSec: windowSec,
          hitCount: config.limit + 1,
        };
      }
    },
  };
}

export function hashRateLimitKey(
  rule: RateLimitRuleName,
  parts: RateLimitKeyParts,
  pepper: string,
): string {
  const normalized = [
    rule,
    parts.email ? normalizeEmail(parts.email) : "",
    parts.ip?.trim() ?? "",
    parts.eventId?.trim() ?? "",
    parts.sessionId?.trim() ?? "",
  ].join("|");
  return hmacSha256Hex(pepper, normalized);
}

export function resolveClientIp(input: {
  remoteAddress?: string;
  forwardedFor?: string | null;
  realIp?: string | null;
  trustedProxy: boolean;
}): string {
  if (input.trustedProxy) {
    const forwarded = input.forwardedFor?.split(",")[0]?.trim();
    if (forwarded) {
      return forwarded;
    }
    const realIp = input.realIp?.trim();
    if (realIp) {
      return realIp;
    }
  }
  return input.remoteAddress?.trim() || "0.0.0.0";
}

export function isTrustedProxyEnabled(
  source: Record<string, string | undefined> = process.env,
): boolean {
  return source.TRUSTED_PROXY?.trim() === "true";
}

function readPepper(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (secret && secret.length >= 32) {
    return secret;
  }
  return "rate-limit-dev-pepper-not-for-production";
}
