import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { sslOptions } from "@/db/client";
import { assertSafeTestDatabaseName } from "../helpers/postgres-admin";

describe("keamanan repository dan database test", () => {
  it("TC-002-27 mengabaikan .env lokal dan hanya melacak .env.example", () => {
    const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" });
    expect(tracked.split("\n")).toContain(".env.example");
    expect(tracked.split("\n")).not.toContain(".env");
    expect(tracked.split("\n")).not.toContain(".env.local");

    execFileSync("git", ["check-ignore", "-q", ".env"]);
    execFileSync("git", ["check-ignore", "-q", ".env.local"]);

    const example = readFileSync(".env.example", "utf8");
    expect(example).toContain("DATABASE_URL=");
    expect(example).toContain("SESSION_SECRET=ganti-dengan-string-acak");
    expect(example).not.toMatch(/sk_live|AKIA|BEGIN PRIVATE KEY/i);
  });

  it("TC-002-28 mengikat port Compose ke 127.0.0.1", () => {
    const compose = readFileSync("docker-compose.yml", "utf8");
    expect(compose).toContain("127.0.0.1:${POSTGRES_PORT:-5432}:5432");
    expect(compose).toContain("127.0.0.1:${MAILPIT_SMTP_PORT:-1025}:1025");
    expect(compose).toContain("127.0.0.1:${MAILPIT_UI_PORT:-8025}:8025");
  });

  it("TC-002-30 menolak pembersihan database di luar prefix test", () => {
    expect(() => assertSafeTestDatabaseName("platform_event")).toThrow(
      /Menolak mengubah database/,
    );
    expect(() => assertSafeTestDatabaseName("platform_event_test")).toThrow(
      /Menolak mengubah database/,
    );
    expect(() =>
      assertSafeTestDatabaseName("platform_event_qa_migrate"),
    ).not.toThrow();
  });

  it("sslmode=require mengenkripsi tanpa memaksa verifikasi sertifikat lokal", () => {
    expect(
      sslOptions(
        "postgresql://platform:contoh@localhost:5432/platform_event?sslmode=require",
      ),
    ).toEqual({ rejectUnauthorized: false });
    expect(
      sslOptions("postgresql://platform:contoh@db.supabase.co:5432/postgres"),
    ).toEqual({ rejectUnauthorized: true });
  });

  it("TC-002-31 menempatkan file fondasi sesuai struktur yang disepakati", () => {
    expect(readFileSync("docker-compose.yml", "utf8")).toContain("mailpit:");
    expect(readFileSync("src/db/client.ts", "utf8")).toContain("drizzle");
    expect(readFileSync("drizzle/0000_initial.sql", "utf8")).toContain(
      "pgcrypto",
    );
  });
});
