import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { sslOptions } from "@/db/client";
import {
  assertDestructiveTestGuard,
  assertSafeTestDatabaseName,
  assertTestDatabaseUrl,
} from "../helpers/postgres-admin";
import { TEST_CA_PEM } from "../helpers/test-ca";

const ORIGINAL_APP_ENV = process.env.APP_ENV;

afterEach(() => {
  if (ORIGINAL_APP_ENV === undefined) {
    delete process.env.APP_ENV;
  } else {
    process.env.APP_ENV = ORIGINAL_APP_ENV;
  }
});

describe("keamanan repository dan database test", () => {
  it("TC-002-27 mengabaikan .env lokal dan hanya melacak .env.example", () => {
    const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" });
    expect(tracked.split("\n")).toContain(".env.example");
    expect(tracked.split("\n")).not.toContain(".env");
    expect(tracked.split("\n")).not.toContain(".env.local");

    execFileSync("git", ["check-ignore", "-q", ".env"]);
    execFileSync("git", ["check-ignore", "-q", ".env.local"]);
    execFileSync("git", ["check-ignore", "-q", ".vercel"]);

    const example = readFileSync(".env.example", "utf8");
    expect(example).toContain("DATABASE_URL=");
    expect(example).toContain("SESSION_SECRET=ganti-dengan-string-acak");
    expect(example).toContain("sslmode=verify-full");
    expect(example).toContain("DATABASE_CA_CERT_PATH");
    expect(example).toContain("placeholder-password-database");
    expect(example).not.toContain("ganti-password-lokal");
    expect(example).not.toMatch(/sk_live|AKIA|BEGIN PRIVATE KEY/i);
  });

  it("TC-002-28 mengikat port Compose ke 127.0.0.1", () => {
    const compose = readFileSync("docker-compose.yml", "utf8");
    expect(compose).toContain("127.0.0.1:${POSTGRES_PORT:-5432}:5432");
    expect(compose).toContain("127.0.0.1:${MAILPIT_SMTP_PORT:-1025}:1025");
    expect(compose).toContain("127.0.0.1:${MAILPIT_UI_PORT:-8025}:8025");
  });

  it("TC-002-30 menolak pembersihan database di luar prefix test", () => {
    process.env.APP_ENV = "test";
    expect(() => assertSafeTestDatabaseName("platform_event")).toThrow(
      /Menolak mengubah database/,
    );
    expect(() => assertSafeTestDatabaseName("platform_event_test")).toThrow(
      /Menolak mengubah database/,
    );
    expect(() =>
      assertSafeTestDatabaseName("platform_event_test_migrate"),
    ).not.toThrow();
    expect(() =>
      assertTestDatabaseUrl(
        "postgresql://platform:contoh@localhost:5432/platform_event",
      ),
    ).toThrow(/harus memuat 'test'/);
    expect(() =>
      assertTestDatabaseUrl(
        "postgresql://platform:contoh@localhost:5432/platform_event_test",
      ),
    ).not.toThrow();
  });

  it("menolak operasi destruktif jika host bukan lokal atau APP_ENV bukan test", () => {
    process.env.APP_ENV = "local";
    expect(() =>
      assertSafeTestDatabaseName("platform_event_test_migrate"),
    ).toThrow(/APP_ENV=test/);
    expect(() =>
      assertDestructiveTestGuard(
        "postgresql://platform:contoh@localhost:5432/platform_event_test",
      ),
    ).toThrow(/APP_ENV harus bernilai test/);

    process.env.APP_ENV = "test";
    expect(() =>
      assertDestructiveTestGuard(
        "postgresql://platform:contoh@db.example.test:5432/platform_event_test",
      ),
    ).toThrow(/Host harus lokal/);
    expect(() =>
      assertTestDatabaseUrl(
        "postgresql://platform:contoh@xxx.supabase.co.:5432/platform_event_test",
      ),
    ).toThrow(/Host harus lokal/);
  });

  it("TLS klien selalu memverifikasi sertifikat", () => {
    expect(
      sslOptions(
        "postgresql://platform:contoh@localhost:5432/platform_event?sslmode=require",
      ),
    ).toEqual(
      expect.objectContaining({
        rejectUnauthorized: true,
        servername: "localhost",
      }),
    );
    expect(
      sslOptions(
        "postgresql://platform:contoh@db.supabase.co:5432/postgres?sslmode=verify-full",
      ),
    ).toEqual(
      expect.objectContaining({
        rejectUnauthorized: true,
        servername: "db.supabase.co",
      }),
    );
    expect(
      sslOptions(
        "postgresql://platform:contoh@203.0.113.10:5432/postgres?sslmode=verify-full",
      ),
    ).toEqual(
      expect.objectContaining({
        rejectUnauthorized: true,
        checkServerIdentity: expect.any(Function),
      }),
    );
    expect(
      sslOptions(
        "postgresql://platform:contoh@203.0.113.10:5432/postgres?sslmode=verify-full",
      ),
    ).not.toEqual(expect.objectContaining({ servername: "localhost" }));
    expect(
      sslOptions(
        "postgresql://platform:contoh@db.supabase.co.:5432/postgres?sslmode=verify-full",
        TEST_CA_PEM,
      ),
    ).toEqual(
      expect.objectContaining({
        rejectUnauthorized: true,
        ca: TEST_CA_PEM,
        servername: "db.supabase.co",
      }),
    );
    expect(
      sslOptions(
        "postgresql://platform:contoh@db.example.test:5432/postgres?sslmode=verify-ca",
      ),
    ).toEqual(
      expect.objectContaining({
        rejectUnauthorized: true,
        checkServerIdentity: expect.any(Function),
      }),
    );
    expect(
      sslOptions("postgresql://platform:contoh@localhost:5432/platform_event"),
    ).toBe(false);
    expect(
      sslOptions("postgresql://platform:contoh@[::1]:5432/platform_event"),
    ).toBe(false);
    expect(readFileSync("src/db/client.ts", "utf8")).not.toContain(
      "rejectUnauthorized: false",
    );
  });

  it("TC-002-31 menempatkan file fondasi sesuai struktur yang disepakati", () => {
    expect(readFileSync("docker-compose.yml", "utf8")).toContain("mailpit:");
    expect(readFileSync("src/db/client.ts", "utf8")).toContain("drizzle");
    expect(readFileSync("drizzle/0000_initial.sql", "utf8")).toContain(
      "pgcrypto",
    );
    expect(readFileSync("drizzle.config.ts", "utf8")).toContain(
      "tidak memakai kebijakan TLS aplikasi",
    );
  });
});
