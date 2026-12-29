import { describe, expect, it } from "vitest";
import { EnvValidationError, formatEnvError, parseEnv } from "@/lib/env";

const validEnv = {
  APP_ENV: "test",
  APP_BASE_URL: "http://localhost:3000",
  DATABASE_URL:
    "postgresql://platform:contoh-password@localhost:5432/platform_event",
  SESSION_SECRET: "a".repeat(32),
  TOKEN_ENCRYPTION_KEY: "b".repeat(32),
  CREDENTIALS_ENCRYPTION_KEY: "c".repeat(32),
  JOB_RUNNER_SECRET: "d".repeat(32),
};

describe("validasi environment", () => {
  it("menerima environment wajib yang lengkap", () => {
    expect(parseEnv(validEnv).APP_ENV).toBe("test");
  });

  it("menyebut nama variabel yang hilang tanpa menampilkan nilai rahasia", () => {
    const secret = "nilai-rahasia-yang-tidak-boleh-tampil";

    try {
      parseEnv({
        ...validEnv,
        DATABASE_URL: undefined,
        SESSION_SECRET: secret.slice(0, 8),
      });
      throw new Error("seharusnya gagal");
    } catch (error) {
      expect(error).toBeInstanceOf(EnvValidationError);
      const message = error instanceof Error ? error.message : "";
      expect(message).toContain("DATABASE_URL");
      expect(message).toContain("SESSION_SECRET");
      expect(message).not.toContain(secret);
      expect(message).not.toContain("contoh-password");
      expect(message).not.toContain(validEnv.DATABASE_URL);
    }
  });

  it("menolak APP_ENV yang tidak dikenal tanpa mencetak nilainya", () => {
    try {
      parseEnv({
        ...validEnv,
        APP_ENV: "production-bukan-nilai-rahasia-tapi-tetap-jangan-dicetak",
      });
      throw new Error("seharusnya gagal");
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      expect(message).toContain("APP_ENV");
      expect(message).not.toContain("production-bukan-nilai");
    }
  });

  it("menyusun pesan hanya dari nama variabel", () => {
    expect(formatEnvError(["SESSION_SECRET", "DATABASE_URL"])).toBe(
      "Environment tidak valid. Periksa variabel: DATABASE_URL, SESSION_SECRET.",
    );
  });
});
