import { isIP } from "node:net";
import { hmacSha256Hex, normalizeEmail, readSessionPepper } from "@/lib/crypto";
import { loadEnv } from "@/lib/env";
import { createLogger, type Logger } from "@/lib/logger";
import { getSql } from "@/db/client";

/**
 * Rate limiting bersama berbasis PostgreSQL.
 * Penghitung di tabel `rate_limits` supaya batas tetap berlaku
 * meskipun request dilayani instance yang berbeda.
 *
 * Algoritma: fixed window. Upsert atomik mencegah lost update.
 * Jika database gagal, aksi sensitif ditolak (fail-closed).
 *
 * Jika IP klien tidak valid, request ditolak. Semua pemanggil tanpa
 * IP tidak digabung ke satu ember bersama.
 */

type SqlClient = ReturnType<typeof getSql>;

export const RATE_LIMIT_RULES = {
  magic_link_request_email: {
    limit: 5,
    windowMs: 15 * 60_000,
    required: ["email"] as const,
  },
  magic_link_request_ip: {
    limit: 20,
    windowMs: 15 * 60_000,
    required: ["ip"] as const,
  },
  magic_link_consume_ip: {
    limit: 20,
    windowMs: 15 * 60_000,
    required: ["ip"] as const,
  },
  registration_ip_event: {
    limit: 10,
    windowMs: 10 * 60_000,
    required: ["ip", "eventId"] as const,
  },
  ticket_resend_email: {
    limit: 3,
    windowMs: 15 * 60_000,
    required: ["email"] as const,
  },
  ticket_resend_ip: {
    limit: 10,
    windowMs: 15 * 60_000,
    required: ["ip"] as const,
  },
  demo_login_ip: {
    limit: 20,
    windowMs: 10 * 60_000,
    required: ["ip"] as const,
  },
  check_in_session: {
    limit: 120,
    windowMs: 60_000,
    required: ["sessionId"] as const,
  },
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

export class RateLimitKeyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RateLimitKeyError";
  }
}

export function createRateLimiter(
  options: {
    sql?: SqlClient;
    pepper?: string;
    now?: () => Date;
    logger?: Logger;
  } = {},
): RateLimiter {
  const sql = options.sql ?? getSql();
  const pepper = readSessionPepper(options.pepper ?? readPepper());
  const log = options.logger ?? createLogger();

  return {
    async consume(rule, parts) {
      const config = RATE_LIMIT_RULES[rule];
      const windowSec = Math.floor(config.windowMs / 1000);

      let keyHash: string;
      try {
        keyHash = hashRateLimitKey(rule, parts, pepper);
      } catch (error) {
        log.error("rate_limit_key_invalid", { rule, error });
        return denied(config.limit, windowSec);
      }

      try {
        const now = options.now?.() ?? null;
        const rows = now
          ? await incrementWithClock(sql, keyHash, windowSec, now)
          : await incrementWithDatabaseClock(sql, keyHash, windowSec);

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
        log.error("rate_limit_store_failed", {
          rule,
          error,
        });
        return denied(config.limit, windowSec);
      }
    },
  };
}

export function hashRateLimitKey(
  rule: RateLimitRuleName,
  parts: RateLimitKeyParts,
  pepper: string,
): string {
  const tuple = buildKeyTuple(rule, parts);
  return hmacSha256Hex(readSessionPepper(pepper), JSON.stringify(tuple));
}

export function buildKeyTuple(
  rule: RateLimitRuleName,
  parts: RateLimitKeyParts,
): string[] {
  const required = RATE_LIMIT_RULES[rule].required;
  const tuple: string[] = [rule];

  for (const field of required) {
    const raw = parts[field];
    if (typeof raw !== "string" || raw.trim() === "") {
      throw new RateLimitKeyError(`Field ${field} wajib untuk aturan ${rule}.`);
    }

    if (field === "email") {
      tuple.push(normalizeEmail(raw));
      continue;
    }
    if (field === "ip") {
      const ip = normalizeIp(raw);
      if (!ip) {
        throw new RateLimitKeyError("Alamat IP tidak valid.");
      }
      tuple.push(ip);
      continue;
    }
    tuple.push(raw.trim());
  }

  return tuple;
}

export function resolveClientIp(input: {
  remoteAddress?: string;
  forwardedFor?: string | null;
  realIp?: string | null;
  trustedProxy: boolean;
  trustedHops?: number;
}): string | null {
  if (input.trustedProxy) {
    const hops = input.trustedHops ?? 1;
    const forwarded = parseForwardedChain(input.forwardedFor);
    if (forwarded.length >= hops) {
      const candidate = forwarded[forwarded.length - hops];
      if (candidate) {
        return candidate;
      }
    }
    const realIp = normalizeIp(input.realIp ?? "");
    if (realIp) {
      return realIp;
    }
  }

  return normalizeIp(input.remoteAddress ?? "");
}

export function isTrustedProxyEnabled(
  source: Record<string, string | undefined> = process.env,
): boolean {
  return source.TRUSTED_PROXY?.trim() === "true";
}

export function readTrustedProxyHops(
  source: Record<string, string | undefined> = process.env,
): number {
  const raw = source.TRUSTED_PROXY_HOPS?.trim();
  const parsed = raw ? Number(raw) : 1;
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : 1;
}

function parseForwardedChain(header: string | null | undefined): string[] {
  if (!header) {
    return [];
  }
  return header
    .split(",")
    .map((part) => normalizeIp(part))
    .filter((part): part is string => part !== null);
}

export function normalizeIp(value: string): string | null {
  const trimmed = value.trim().replace(/^\[|\]$/g, "");
  if (!trimmed) {
    return null;
  }
  return isIP(trimmed) ? trimmed : null;
}

function readPepper(): string {
  return loadEnv().SESSION_SECRET;
}

function denied(limit: number, windowSec: number): RateLimitResult {
  return {
    allowed: false,
    remaining: 0,
    retryAfterSec: windowSec,
    hitCount: limit + 1,
  };
}

async function incrementWithDatabaseClock(
  sql: SqlClient,
  keyHash: string,
  windowSec: number,
) {
  return sql<{ hit_count: number; expires_at: Date }[]>`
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
}

async function incrementWithClock(
  sql: SqlClient,
  keyHash: string,
  windowSec: number,
  now: Date,
) {
  const epoch = Math.floor(now.getTime() / 1000);
  const windowStart = Math.floor(epoch / windowSec) * windowSec;
  return sql<{ hit_count: number; expires_at: Date }[]>`
    insert into rate_limits (
      key_hash, window_started_at, hit_count, expires_at
    )
    values (
      ${keyHash},
      to_timestamp(${windowStart}),
      1,
      to_timestamp(${windowStart + windowSec})
    )
    on conflict (key_hash, window_started_at)
    do update set hit_count = rate_limits.hit_count + 1
    returning hit_count, expires_at
  `;
}
