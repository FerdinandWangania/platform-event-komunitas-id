import { afterAll, describe, expect, it } from "vitest";
import { GET } from "@/app/api/health/route";
import { closeDb } from "@/db/client";
import { resetEnvCache } from "@/lib/env";
import { checkDatabaseHealth, pingDatabase } from "@/lib/health";
import { CANARY_TOKEN } from "../helpers/env-fixture";
import { startHangTcpServer } from "../helpers/hang-tcp-server";
import { requireDatabaseUrl } from "../helpers/postgres-admin";

const ORIGINAL_DATABASE_URL = process.env.DATABASE_URL;

afterAll(async () => {
  if (ORIGINAL_DATABASE_URL) {
    process.env.DATABASE_URL = ORIGINAL_DATABASE_URL;
  }
  resetEnvCache();
  await closeDb();
});

describe("health check PostgreSQL", () => {
  it("TC-006-08 database hidup mengembalikan 200 lewat handler", async () => {
    process.env.DATABASE_URL = requireDatabaseUrl();
    resetEnvCache();

    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok", database: "up" });
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  it("TC-006-08 database tidak dapat diakses mengembalikan 503", async () => {
    process.env.DATABASE_URL = `postgresql://platform:${CANARY_TOKEN}@127.0.0.1:1/platform_event_test`;
    resetEnvCache();

    const result = await checkDatabaseHealth(pingDatabase);
    expect(result.httpStatus).toBe(503);
    expect(result.body).toEqual({ status: "degraded", database: "down" });
    expect(JSON.stringify(result)).not.toContain(CANARY_TOKEN);
  });

  it("TC-006-09 koneksi menggantung gagal dalam 2-3 detik tanpa membocorkan canary", async () => {
    const hang = await startHangTcpServer();
    process.env.DATABASE_URL = `postgresql://platform:${CANARY_TOKEN}@127.0.0.1:${hang.port}/platform_event_test`;
    resetEnvCache();

    try {
      const started = Date.now();
      const result = await checkDatabaseHealth(pingDatabase);
      const elapsed = Date.now() - started;
      expect(result.httpStatus).toBe(503);
      expect(elapsed).toBeLessThan(3500);
      expect(JSON.stringify(result)).not.toContain(CANARY_TOKEN);
      expect(JSON.stringify(result)).not.toContain(String(hang.port));
    } finally {
      await hang.close();
    }
  });

  it("TC-006-10 setelah database pulih, health kembali ok tanpa cache", async () => {
    process.env.DATABASE_URL = `postgresql://platform:${CANARY_TOKEN}@127.0.0.1:1/platform_event_test`;
    resetEnvCache();
    const down = await checkDatabaseHealth(pingDatabase);
    expect(down.body.database).toBe("down");

    process.env.DATABASE_URL = requireDatabaseUrl();
    resetEnvCache();
    const up = await checkDatabaseHealth(pingDatabase);
    expect(up.httpStatus).toBe(200);
    expect(up.body).toEqual({ status: "ok", database: "up" });
  });
});
