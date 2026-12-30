import { afterEach, describe, expect, it } from "vitest";
import { GET } from "@/app/api/health/route";
import { resetEnvCache } from "@/lib/env";
import {
  checkDatabaseHealth,
  HEALTH_QUERY_TIMEOUT_MS,
  healthHeaders,
} from "@/lib/health";
import { CANARY_TOKEN, validEnv } from "../helpers/env-fixture";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL_ENV)) {
      delete process.env[key];
    }
  }
  Object.assign(process.env, ORIGINAL_ENV);
  resetEnvCache();
});

describe("health check", () => {
  it("TC-006-08 dan TC-006-12 database hidup: 200 dan JSON ok/up", async () => {
    const result = await checkDatabaseHealth(async () => undefined);
    expect(result.httpStatus).toBe(200);
    expect(result.body).toEqual({ status: "ok", database: "up" });
  });

  it("TC-006-08 database mati: 503 dan JSON degraded/down", async () => {
    const result = await checkDatabaseHealth(async () => {
      throw new Error("koneksi gagal");
    });
    expect(result.httpStatus).toBe(503);
    expect(result.body).toEqual({ status: "degraded", database: "down" });
  });

  it("TC-006-09 database menggantung gagal dalam 2-3 detik", async () => {
    expect(HEALTH_QUERY_TIMEOUT_MS).toBeGreaterThanOrEqual(2000);
    expect(HEALTH_QUERY_TIMEOUT_MS).toBeLessThanOrEqual(3000);

    const started = Date.now();
    const result = await checkDatabaseHealth(
      () => new Promise(() => undefined),
    );
    const elapsed = Date.now() - started;

    expect(result.httpStatus).toBe(503);
    expect(result.body).toEqual({ status: "degraded", database: "down" });
    expect(elapsed).toBeGreaterThanOrEqual(HEALTH_QUERY_TIMEOUT_MS - 50);
    expect(elapsed).toBeLessThan(3500);
  });

  it("TC-006-10 header Cache-Control no-store dan hasil tidak di-cache", async () => {
    expect(healthHeaders()).toEqual({ "Cache-Control": "no-store" });

    let calls = 0;
    const ping = async () => {
      calls += 1;
      if (calls === 1) {
        throw new Error("mati");
      }
    };

    const first = await checkDatabaseHealth(ping);
    const second = await checkDatabaseHealth(ping);
    expect(first.body.database).toBe("down");
    expect(second.body.database).toBe("up");
    expect(calls).toBe(2);
  });

  it("TC-006-11 body health tidak memuat canary, URL, atau stack", async () => {
    const leak = `postgresql://platform:${CANARY_TOKEN}@db.supabase.co:5432/postgres`;
    const result = await checkDatabaseHealth(async () => {
      const error = new Error(`gagal ${leak}`);
      error.stack = `Error: ${leak}\n    at secret`;
      throw error;
    });

    const serialized = JSON.stringify(result);
    expect(serialized).not.toContain(CANARY_TOKEN);
    expect(serialized).not.toContain("db.supabase.co");
    expect(serialized).not.toContain("postgresql://");
    expect(serialized).not.toContain("at secret");
    expect(result.body).toEqual({ status: "degraded", database: "down" });
  });

  it("TC-006-12 handler GET memakai bentuk JSON yang disepakati", async () => {
    Object.assign(
      process.env,
      validEnv({
        DATABASE_URL: `postgresql://platform:${CANARY_TOKEN}@127.0.0.1:1/platform_event_test`,
      }),
    );
    resetEnvCache();
    const response = await GET();
    const body = (await response.json()) as Record<string, unknown>;
    expect(Object.keys(body).sort()).toEqual(["database", "status"]);
    expect(["ok", "degraded"]).toContain(body.status);
    expect(["up", "down"]).toContain(body.database);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    const text = JSON.stringify(body);
    expect(text).not.toMatch(/postgres(ql)?:\/\//i);
    expect(text).not.toContain("password");
  });
});
