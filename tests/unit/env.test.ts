import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  EnvValidationError,
  formatEnvError,
  getMigrationDatabaseUrl,
  parseEnv,
} from "@/lib/env";
import { loadEnvFiles } from "@/lib/load-env-files";
import {
  CANARY_TOKEN,
  REQUIRED_ENV_KEYS,
  validEnv,
} from "../helpers/env-fixture";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in ORIGINAL_ENV)) {
      delete process.env[key];
    }
  }
  Object.assign(process.env, ORIGINAL_ENV);
});

describe("validasi environment", () => {
  it("TC-002-16 menerima fixture lengkap untuk local dan test", () => {
    expect(parseEnv(validEnv({ APP_ENV: "local" })).APP_ENV).toBe("local");
    expect(parseEnv(validEnv({ APP_ENV: "test" })).LOG_LEVEL).toBe("info");
  });

  it.each(REQUIRED_ENV_KEYS)(
    "TC-002-17 menolak %s yang hilang, kosong, atau hanya spasi",
    (key) => {
      for (const value of [undefined, "", "   "]) {
        expect(() => parseEnv(validEnv({ [key]: value }))).toThrow(
          EnvValidationError,
        );
        try {
          parseEnv(validEnv({ [key]: value }));
        } catch (error) {
          expect(error).toBeInstanceOf(EnvValidationError);
          expect((error as EnvValidationError).variableNames).toContain(key);
          expect((error as Error).message).toContain(key);
        }
      }
    },
  );

  it("TC-002-18 menolak format environment yang salah", () => {
    const cases: Array<[string, Record<string, string>]> = [
      ["APP_ENV", { APP_ENV: "unknown" }],
      ["APP_BASE_URL", { APP_BASE_URL: "bukan-url" }],
      ["DATABASE_URL", { DATABASE_URL: "mysql://localhost/db" }],
      ["SESSION_SECRET", { SESSION_SECRET: "terlalu-pendek" }],
    ];

    for (const [key, override] of cases) {
      try {
        parseEnv(validEnv(override));
        throw new Error("seharusnya gagal");
      } catch (error) {
        expect((error as Error).message).toContain(key);
        expect((error as Error).message).not.toContain("unknown");
        expect((error as Error).message).not.toContain("bukan-url");
        expect((error as Error).message).not.toContain("mysql://");
      }
    }
  });

  it("TC-002-19 menolak secret 31 karakter dan menerima 32 karakter", () => {
    expect(() =>
      parseEnv(validEnv({ SESSION_SECRET: "a".repeat(31) })),
    ).toThrow(EnvValidationError);
    expect(
      parseEnv(validEnv({ SESSION_SECRET: "a".repeat(32) })).SESSION_SECRET,
    ).toHaveLength(32);
  });

  it("TC-002-20 melaporkan beberapa nama sekaligus tanpa canary", () => {
    try {
      parseEnv(
        validEnv({
          DATABASE_URL: undefined,
          SESSION_SECRET: CANARY_TOKEN,
        }),
      );
      throw new Error("seharusnya gagal");
    } catch (error) {
      const err = error as EnvValidationError;
      expect(err.variableNames).toEqual(
        expect.arrayContaining(["DATABASE_URL", "SESSION_SECRET"]),
      );
      expect(err.message).toContain("DATABASE_URL");
      expect(err.message).toContain("SESSION_SECRET");
      expect(err.message).not.toContain(CANARY_TOKEN);
      expect(JSON.stringify(err)).not.toContain(CANARY_TOKEN);
      expect(String(err.cause ?? "")).not.toContain(CANARY_TOKEN);
    }
  });

  it("menolak placeholder .env.example meskipun panjangnya cukup", () => {
    const placeholder = "ganti-dengan-string-acak-minimal-32-karakter";
    expect(placeholder.length).toBeGreaterThanOrEqual(32);

    for (const appEnv of ["local", "test", "demo", "selfhost"]) {
      try {
        parseEnv(
          validEnv({
            APP_ENV: appEnv,
            SESSION_SECRET: placeholder,
          }),
        );
        throw new Error("seharusnya gagal");
      } catch (error) {
        expect((error as Error).message).toContain("SESSION_SECRET");
        expect((error as Error).message).not.toContain(placeholder);
      }
    }
  });

  it("TC-002-22 memakai environment proses sebelum file env", () => {
    const dir = mkdtempSync(join(tmpdir(), "env-priority-"));
    writeFileSync(join(dir, ".env"), "APP_ENV=from-env-file\n");
    writeFileSync(join(dir, ".env.local"), "APP_ENV=from-env-local\n");

    process.env.APP_ENV = "from-process";
    loadEnvFiles(dir);
    expect(process.env.APP_ENV).toBe("from-process");

    delete process.env.APP_ENV;
    loadEnvFiles(dir);
    expect(process.env.APP_ENV).toBe("from-env-local");
  });

  it("membaca baris env yang diawali export", () => {
    const dir = mkdtempSync(join(tmpdir(), "env-export-"));
    writeFileSync(
      join(dir, ".env"),
      "export DATABASE_URL=postgresql://localhost/db\n",
    );
    delete process.env.DATABASE_URL;
    loadEnvFiles(dir);
    expect(process.env.DATABASE_URL).toBe("postgresql://localhost/db");
  });

  it("menyusun pesan hanya dari nama variabel", () => {
    expect(formatEnvError(["SESSION_SECRET", "DATABASE_URL"])).toBe(
      "Environment tidak valid. Periksa variabel: DATABASE_URL, SESSION_SECRET.",
    );
  });

  it("TC-002-13 menolak migration jika kedua URL database kosong", () => {
    expect(() =>
      getMigrationDatabaseUrl({
        DATABASE_URL: "",
        DIRECT_DATABASE_URL: "",
      }),
    ).toThrow(EnvValidationError);
  });
});
