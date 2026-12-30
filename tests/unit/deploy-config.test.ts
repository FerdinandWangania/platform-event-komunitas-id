import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseEnv, EnvValidationError } from "@/lib/env";
import { assertMigrationsAllowedInThisProcess } from "@/lib/migrate-guard";
import { SECURITY_HEADERS } from "@/lib/security-headers";
import { CANARY_TOKEN, validEnv } from "../helpers/env-fixture";

function demoEnv(
  overrides: Record<string, string | undefined> = {},
): Record<string, string | undefined> {
  return validEnv({
    APP_ENV: "demo",
    APP_BASE_URL: "https://demo.example.test",
    TRUSTED_PROXY: "true",
    TRUSTED_PROXY_HOPS: "1",
    PAYMENT_MODE: "sandbox",
    DATABASE_URL:
      "postgresql://platform:secret-bukan-placeholder-32chars@db.example.test:5432/postgres?sslmode=verify-full",
    DIRECT_DATABASE_URL:
      "postgresql://platform:secret-bukan-placeholder-32chars@db.example.test:5432/postgres?sslmode=verify-full",
    ...overrides,
  });
}

describe("konfigurasi deployment US-006", () => {
  it("TC-006-06 menolak APP_ENV=demo dengan PAYMENT_MODE production atau live", () => {
    for (const mode of ["production", "live"]) {
      try {
        parseEnv(demoEnv({ PAYMENT_MODE: mode }));
        throw new Error("seharusnya gagal");
      } catch (error) {
        expect(error).toBeInstanceOf(EnvValidationError);
        const err = error as EnvValidationError;
        expect(err.variableNames).toEqual(["PAYMENT_MODE"]);
        expect(err.message).toContain("PAYMENT_MODE");
        expect(err.message).not.toContain(mode);
        expect(err.message).not.toContain(CANARY_TOKEN);
      }
    }

    for (const empty of [undefined, "", "   "]) {
      const parsed = parseEnv(demoEnv({ PAYMENT_MODE: empty }));
      expect(parsed.APP_ENV).toBe("demo");
      expect(parsed.PAYMENT_MODE).toBe("sandbox");
    }
  });

  it("TC-006-06 PAYMENT_MODE default sandbox di lingkungan lain", () => {
    expect(parseEnv(validEnv({ PAYMENT_MODE: undefined })).PAYMENT_MODE).toBe(
      "sandbox",
    );
    expect(parseEnv(validEnv({ PAYMENT_MODE: "" })).PAYMENT_MODE).toBe(
      "sandbox",
    );
  });

  it("TC-006-06 pesan error hanya menyebut nama variabel", () => {
    try {
      parseEnv(
        demoEnv({
          PAYMENT_MODE: "production",
          SESSION_SECRET: CANARY_TOKEN.padEnd(32, "x"),
        }),
      );
      throw new Error("seharusnya gagal");
    } catch (error) {
      const message = (error as Error).message;
      expect(message).toContain("PAYMENT_MODE");
      expect(message).not.toContain("production");
      expect(message).not.toContain(CANARY_TOKEN);
    }
  });

  it("TC-006-07 memasang header CSP, Referrer-Policy, dan nosniff", () => {
    const byKey = Object.fromEntries(
      SECURITY_HEADERS.map((header) => [header.key, header.value]),
    );
    expect(byKey["Content-Security-Policy"]).toContain("default-src 'self'");
    expect(byKey["Referrer-Policy"]).toBe("no-referrer");
    expect(byKey["X-Content-Type-Options"]).toBe("nosniff");

    const nextConfig = readFileSync("next.config.ts", "utf8");
    expect(nextConfig).toContain("SECURITY_HEADERS");
  });

  it("TC-006-14 klien database menonaktifkan prepared statement", () => {
    const client = readFileSync("src/db/client.ts", "utf8");
    expect(client).toContain("prepare: false");
  });

  it("TC-006-15 menolak secret yang ditaruh di NEXT_PUBLIC_", () => {
    try {
      parseEnv(
        validEnv({
          NEXT_PUBLIC_SESSION_SECRET: CANARY_TOKEN,
        }),
      );
      throw new Error("seharusnya gagal");
    } catch (error) {
      expect((error as EnvValidationError).variableNames).toContain(
        "NEXT_PUBLIC_SESSION_SECRET",
      );
      expect((error as Error).message).not.toContain(CANARY_TOKEN);
    }
  });

  it("TC-006-17 menolak migration remote di CI atau build Vercel", () => {
    expect(() =>
      assertMigrationsAllowedInThisProcess({
        CI: "true",
        DATABASE_URL:
          "postgresql://platform:secret@db.example.supabase.co:5432/postgres?sslmode=verify-full",
      }),
    ).toThrow(/database remote ditolak/);

    expect(() =>
      assertMigrationsAllowedInThisProcess({
        VERCEL: "1",
        DIRECT_DATABASE_URL:
          "postgresql://platform:secret@db.example.supabase.co:5432/postgres?sslmode=verify-full",
      }),
    ).toThrow(/database remote ditolak/);

    expect(() =>
      assertMigrationsAllowedInThisProcess({
        CI: "true",
        DATABASE_URL:
          "postgresql://platform:ci-postgres-password@localhost:5432/platform_event_test",
      }),
    ).not.toThrow();
  });

  it("TC-006-03 dan TC-006-18 gitignore, runbook, dan panduan deploy tersedia", () => {
    const gitignore = readFileSync(".gitignore", "utf8");
    expect(gitignore).toMatch(/^\.env\*$/m);
    expect(gitignore).toMatch(/^\.vercel$/m);

    const runbook = readFileSync("docs/runbook.md", "utf8");
    expect(runbook).toMatch(/dijeda|paused/i);
    expect(runbook).toMatch(/migration/i);
    expect(runbook).toMatch(/rollback|kembalikan/i);

    const guide = readFileSync("docs/deploy-vercel-supabase.md", "utf8");
    expect(guide).toContain("DATABASE_CA_CERT");
    expect(guide).toContain("TRUSTED_PROXY");
    expect(guide).toContain("6543");
    const vercelEnvSection =
      guide.split("### Environment variables")[1]?.split("### Mengapa")[0] ??
      "";
    expect(vercelEnvSection).not.toMatch(/^- `DIRECT_DATABASE_URL` =/m);
    expect(vercelEnvSection).toContain(
      "Jangan isi `DIRECT_DATABASE_URL` di Vercel.",
    );
    expect(vercelEnvSection).toMatch(/PAYMENT_MODE.*otomatis `sandbox`/i);
    expect(guide).toMatch(/\/api\/health.*belum memiliki rate limit/i);
  });
});
