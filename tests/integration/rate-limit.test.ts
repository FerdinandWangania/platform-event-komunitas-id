import { randomBytes } from "node:crypto";
import postgres from "postgres";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createPostgresClient } from "@/db/client";
import { createLogger } from "@/lib/logger";
import {
  RATE_LIMIT_RULES,
  createRateLimiter,
  hashRateLimitKey,
  type RateLimitRuleName,
} from "@/lib/rate-limit";
import { requireDatabaseUrl } from "../helpers/postgres-admin";

const databaseUrl = requireDatabaseUrl();
const PEPPER = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";

const ADR_LIMITS = {
  magic_link_request_email: { limit: 5, windowMs: 15 * 60_000 },
  magic_link_request_ip: { limit: 20, windowMs: 15 * 60_000 },
  magic_link_consume_ip: { limit: 20, windowMs: 15 * 60_000 },
  registration_ip_event: { limit: 10, windowMs: 10 * 60_000 },
  ticket_resend_email: { limit: 3, windowMs: 15 * 60_000 },
  ticket_resend_ip: { limit: 10, windowMs: 15 * 60_000 },
  demo_login_ip: { limit: 20, windowMs: 10 * 60_000 },
  check_in_session: { limit: 120, windowMs: 60_000 },
} as const;

describe("rate limit PostgreSQL", () => {
  let sql: ReturnType<typeof postgres>;

  beforeAll(() => {
    sql = postgres(databaseUrl, {
      max: 4,
      prepare: false,
      onnotice: () => undefined,
    });
  });

  beforeEach(async () => {
    await sql`delete from rate_limits`;
  });

  afterAll(async () => {
    await sql`delete from rate_limits`;
    await sql.end({ timeout: 5 });
  });

  it("TC-003-10 menolak request ke N+1 untuk setiap aturan ADR 3.6", async () => {
    const limiter = createRateLimiter({ sql, pepper: PEPPER });
    const samples: Array<{
      rule: RateLimitRuleName;
      parts: {
        email?: string;
        ip?: string;
        eventId?: string;
        sessionId?: string;
      };
    }> = [
      {
        rule: "magic_link_request_email",
        parts: { email: "satu@example.test" },
      },
      { rule: "magic_link_request_ip", parts: { ip: "192.0.2.10" } },
      { rule: "magic_link_consume_ip", parts: { ip: "192.0.2.11" } },
      {
        rule: "registration_ip_event",
        parts: {
          ip: "192.0.2.12",
          eventId: "33333333-3333-4333-8333-333333333333",
        },
      },
      { rule: "ticket_resend_email", parts: { email: "dua@example.test" } },
      { rule: "ticket_resend_ip", parts: { ip: "192.0.2.13" } },
      { rule: "demo_login_ip", parts: { ip: "192.0.2.14" } },
      { rule: "check_in_session", parts: { sessionId: "sesi-staff-1" } },
    ];

    for (const sample of samples) {
      expect(RATE_LIMIT_RULES[sample.rule].limit).toBe(
        ADR_LIMITS[sample.rule].limit,
      );
      expect(RATE_LIMIT_RULES[sample.rule].windowMs).toBe(
        ADR_LIMITS[sample.rule].windowMs,
      );
      const limit = ADR_LIMITS[sample.rule].limit;
      for (let i = 0; i < limit; i += 1) {
        const result = await limiter.consume(sample.rule, sample.parts);
        expect(result.allowed).toBe(true);
      }
      const denied = await limiter.consume(sample.rule, sample.parts);
      expect(denied.allowed).toBe(false);
    }

    const windows = await sql<{ duration_sec: string }[]>`
      select extract(epoch from (expires_at - window_started_at))::text as duration_sec
      from rate_limits
    `;
    const durations = new Set(windows.map((row) => Number(row.duration_sec)));
    expect(durations.has(15 * 60)).toBe(true);
    expect(durations.has(10 * 60)).toBe(true);
    expect(durations.has(60)).toBe(true);
  });

  it("TC-003-11 dan TC-003-12 berbagi batas antar instance dan request paralel", async () => {
    const sqlA = createPostgresClient(databaseUrl, { max: 4 });
    const sqlB = createPostgresClient(databaseUrl, { max: 4 });
    try {
      const instanceA = createRateLimiter({ sql: sqlA, pepper: PEPPER });
      const instanceB = createRateLimiter({ sql: sqlB, pepper: PEPPER });
      const parts = { email: "paralel@example.test" };

      const sequential = [];
      sequential.push(
        await instanceA.consume("magic_link_request_email", parts),
      );
      sequential.push(
        await instanceB.consume("magic_link_request_email", parts),
      );
      expect(sequential.every((item) => item.allowed)).toBe(true);

      await sql`delete from rate_limits`;

      const jobs = Array.from({ length: 20 }, (_, index) => {
        const limiter = index % 2 === 0 ? instanceA : instanceB;
        return limiter.consume("magic_link_request_email", {
          email: "bersama@example.test",
        });
      });
      const results = await Promise.all(jobs);
      expect(results.filter((item) => item.allowed)).toHaveLength(5);
      expect(results.filter((item) => !item.allowed)).toHaveLength(15);

      const rows = await sql<{ hit_count: number }[]>`
        select hit_count from rate_limits
      `;
      expect(rows).toHaveLength(1);
      expect(rows[0]?.hit_count).toBe(20);
    } finally {
      await sqlA.end({ timeout: 5 });
      await sqlB.end({ timeout: 5 });
    }
  });

  it("TC-003-13 restart tidak mereset penghitung; window baru mengizinkan lagi", async () => {
    let now = new Date("2027-01-03T17:30:00.000Z");
    const first = createRateLimiter({
      sql,
      pepper: PEPPER,
      now: () => now,
    });
    const parts = { email: "window@example.test" };
    for (let i = 0; i < 5; i += 1) {
      expect(
        (await first.consume("magic_link_request_email", parts)).allowed,
      ).toBe(true);
    }
    expect(
      (await first.consume("magic_link_request_email", parts)).allowed,
    ).toBe(false);

    const restarted = createRateLimiter({
      sql,
      pepper: PEPPER,
      now: () => now,
    });
    expect(
      (await restarted.consume("magic_link_request_email", parts)).allowed,
    ).toBe(false);

    now = new Date("2027-01-03T17:44:59.000Z");
    expect(
      (await restarted.consume("magic_link_request_email", parts)).allowed,
    ).toBe(false);

    now = new Date("2027-01-03T17:45:00.000Z");
    expect(
      (await restarted.consume("magic_link_request_email", parts)).allowed,
    ).toBe(true);
  });

  it("TC-003-14 memisahkan kunci dan menormalisasi email", async () => {
    const limiter = createRateLimiter({ sql, pepper: PEPPER });

    for (let i = 0; i < 20; i += 1) {
      const result = await limiter.consume("magic_link_request_ip", {
        ip: "192.0.2.10",
      });
      expect(result.allowed).toBe(true);
    }
    expect(
      (await limiter.consume("magic_link_request_ip", { ip: "192.0.2.10" }))
        .allowed,
    ).toBe(false);

    expect(
      (
        await limiter.consume("magic_link_request_email", {
          email: "lain@example.test",
        })
      ).allowed,
    ).toBe(true);

    const first = await limiter.consume("magic_link_request_email", {
      email: " Peserta@Example.TEST ",
      ip: "192.0.2.10",
    });
    const second = await limiter.consume("magic_link_request_email", {
      email: "peserta@example.test",
      ip: "192.0.2.11",
    });
    expect(first.hitCount).toBe(1);
    expect(second.hitCount).toBe(2);

    expect(
      hashRateLimitKey(
        "magic_link_request_email",
        { email: " Peserta@Example.TEST ", ip: "192.0.2.10" },
        PEPPER,
      ),
    ).toBe(
      hashRateLimitKey(
        "magic_link_request_email",
        { email: "peserta@example.test", ip: "192.0.2.11" },
        PEPPER,
      ),
    );

    const otherAction = await limiter.consume("ticket_resend_email", {
      email: "peserta@example.test",
    });
    expect(otherAction.allowed).toBe(true);
    expect(otherAction.hitCount).toBe(1);

    const missing = await limiter.consume("magic_link_request_email", {});
    expect(missing.allowed).toBe(false);
  });

  it("TC-003-16 menolak aksi jika database rate limit gagal", async () => {
    const lines: string[] = [];
    const failing = postgres(
      "postgresql://platform:contoh-password@127.0.0.1:1/platform_event_test",
      { max: 1, prepare: false, connect_timeout: 1, onnotice: () => undefined },
    );
    const limiter = createRateLimiter({
      sql: failing,
      pepper: PEPPER,
      logger: createLogger({
        stream: {
          write(chunk) {
            lines.push(chunk);
          },
        },
      }),
    });
    try {
      const result = await limiter.consume("demo_login_ip", {
        ip: "192.0.2.10",
      });
      expect(result.allowed).toBe(false);
    } finally {
      await failing.end({ timeout: 1 }).catch(() => undefined);
    }

    const output = lines.join("");
    expect(output).toContain("rate_limit_store_failed");
    expect(output).not.toContain("contoh-password");
    expect(output).not.toContain("192.0.2.10");
  });

  it("TC-003-22 tidak menyimpan email lengkap pada kunci rate limit", async () => {
    const lines: string[] = [];
    const email = `peserta.${randomBytes(6).toString("hex")}@example.test`;
    const limiter = createRateLimiter({
      sql,
      pepper: PEPPER,
      logger: createLogger({
        stream: {
          write(chunk) {
            lines.push(chunk);
          },
        },
      }),
    });
    await limiter.consume("magic_link_request_email", { email });

    const rows = await sql<{ key_hash: string }[]>`
      select key_hash from rate_limits
    `;
    expect(rows[0]?.key_hash).toBeTruthy();
    expect(rows[0]?.key_hash).not.toContain(email);
    expect(JSON.stringify(rows)).not.toContain(email);

    const failing = postgres(
      "postgresql://platform:contoh-password@127.0.0.1:1/platform_event_test",
      { max: 1, prepare: false, connect_timeout: 1, onnotice: () => undefined },
    );
    const failingLimiter = createRateLimiter({
      sql: failing,
      pepper: PEPPER,
      logger: createLogger({
        stream: {
          write(chunk) {
            lines.push(chunk);
          },
        },
      }),
    });
    try {
      const denied = await failingLimiter.consume("magic_link_request_email", {
        email,
      });
      expect(denied.allowed).toBe(false);
    } finally {
      await failing.end({ timeout: 1 }).catch(() => undefined);
    }

    const output = lines.join("");
    expect(output).toContain("rate_limit_store_failed");
    expect(output).not.toContain(email);
  });
});
