import { describe, expect, it } from "vitest";
import {
  createEmailProviderFromEnv,
  DEFAULT_EMAIL_FROM,
  resolveEmailProviderConfig,
} from "@/adapters/email";
import { EnvValidationError, parseEnv } from "@/lib/env";
import { validEnv } from "../helpers/env-fixture";

const DEMO_BASE = {
  APP_ENV: "demo",
  APP_BASE_URL: "https://demo.example.test",
  TRUSTED_PROXY: "true",
  TRUSTED_PROXY_HOPS: "1",
  DATABASE_URL:
    "postgresql://platform:secret-bukan-placeholder-32chars@db.example.test:5432/postgres?sslmode=verify-full",
};

const RESEND_ENV = {
  EMAIL_PROVIDER: "resend",
  RESEND_API_KEY: "re_test_key_123456789",
  EMAIL_FROM: "Platform Event Komunitas <no-reply@example.test>",
};

describe("konfigurasi provider email", () => {
  it("TC-004-02 memilih provider dari EMAIL_PROVIDER tanpa mengubah pemanggil", () => {
    const cases: Array<{
      provider: "resend" | "smtp" | "simulated";
      overrides: Record<string, string>;
    }> = [
      { provider: "smtp", overrides: { EMAIL_PROVIDER: "smtp" } },
      { provider: "simulated", overrides: { EMAIL_PROVIDER: "simulated" } },
      { provider: "resend", overrides: RESEND_ENV },
    ];

    for (const item of cases) {
      const env = parseEnv(validEnv(item.overrides));
      const provider = createEmailProviderFromEnv(env);
      expect(provider.name).toBe(item.provider);
    }
  });

  it("default EMAIL_PROVIDER adalah simulated dan tidak butuh kredensial", () => {
    const env = parseEnv(validEnv());
    expect(env.EMAIL_PROVIDER).toBe("simulated");
    expect(env.EMAIL_FROM).toBeUndefined();
    expect(env.SMTP_HOST).toBe("localhost");
    expect(env.SMTP_PORT).toBe(1025);
    expect(env.SMTP_SECURE).toBe(false);
    expect(env.EMAIL_SIMULATION_SHOW_LINKS).toBe(false);
    expect(createEmailProviderFromEnv(env).name).toBe("simulated");
  });

  it("TC-004-02 provider Resend mewajibkan API key dan EMAIL_FROM yang valid", () => {
    const missing = expectEnvError({
      EMAIL_PROVIDER: "resend",
      RESEND_API_KEY: undefined,
      EMAIL_FROM: undefined,
    });
    expect(missing).toEqual(
      expect.arrayContaining(["RESEND_API_KEY", "EMAIL_FROM"]),
    );

    expect(
      expectEnvError({
        ...RESEND_ENV,
        RESEND_API_KEY: "re_xxxxxxxxx",
      }),
    ).toContain("RESEND_API_KEY");

    expect(
      expectEnvError({
        ...RESEND_ENV,
        EMAIL_FROM: "bukan-email",
      }),
    ).toContain("EMAIL_FROM");

    expect(
      expectEnvError({
        ...RESEND_ENV,
        EMAIL_FROM: "Nama\r\nBcc: lain@example.test <no-reply@example.test>",
      }),
    ).toContain("EMAIL_FROM");

    const env = parseEnv(validEnv(RESEND_ENV));
    const config = resolveEmailProviderConfig(env);
    expect(config.emailFrom).toBe(RESEND_ENV.EMAIL_FROM);
    expect(config.resendApiKey).toBe(RESEND_ENV.RESEND_API_KEY);
    expect(createEmailProviderFromEnv(env).name).toBe("resend");
  });

  it("mengatur default pengirim SMTP lokal dan TLS untuk host remote", () => {
    const local = resolveEmailProviderConfig(
      parseEnv(validEnv({ EMAIL_PROVIDER: "smtp" })),
    );
    expect(local.emailFrom).toBe(DEFAULT_EMAIL_FROM);
    expect(local.smtp).toMatchObject({
      host: "localhost",
      port: 1025,
      secure: false,
      requireTls: false,
    });

    const remote = resolveEmailProviderConfig(
      parseEnv(
        validEnv({
          EMAIL_PROVIDER: "smtp",
          SMTP_HOST: "smtp.example.test",
          SMTP_PORT: "587",
        }),
      ),
    );
    expect(remote.smtp).toMatchObject({
      host: "smtp.example.test",
      port: 587,
      secure: false,
      requireTls: true,
    });

    const secureRemote = resolveEmailProviderConfig(
      parseEnv(
        validEnv({
          EMAIL_PROVIDER: "smtp",
          SMTP_HOST: "smtp.example.test",
          SMTP_PORT: "465",
          SMTP_SECURE: "true",
        }),
      ),
    );
    expect(secureRemote.smtp).toMatchObject({
      secure: true,
      requireTls: false,
    });
  });

  it("memvalidasi kredensial SMTP berpasangan dan TLS lokal", () => {
    expect(
      expectEnvError({
        EMAIL_PROVIDER: "smtp",
        SMTP_USER: "user",
        SMTP_PASSWORD: undefined,
      }),
    ).toContain("SMTP_PASSWORD");

    expect(
      expectEnvError({
        EMAIL_PROVIDER: "smtp",
        SMTP_USER: "user",
        SMTP_PASSWORD: "rahasia",
        SMTP_SECURE: "false",
      }),
    ).toContain("SMTP_SECURE");

    const tls = parseEnv(
      validEnv({
        EMAIL_PROVIDER: "smtp",
        SMTP_USER: "user",
        SMTP_PASSWORD: "rahasia",
        SMTP_SECURE: "true",
      }),
    );
    expect(tls.SMTP_USER).toBe("user");
    expect(tls.SMTP_SECURE).toBe(true);
  });

  it("TC-004-03 izin pratinjau tautan simulasi hanya untuk lokal atau demo opt-in", () => {
    expect(
      resolveEmailProviderConfig(parseEnv(validEnv({ APP_ENV: "local" })))
        .allowSimulatedLinkPreview,
    ).toBe(true);

    expect(
      resolveEmailProviderConfig(
        parseEnv(validEnv({ ...DEMO_BASE, EMAIL_PROVIDER: "simulated" })),
      ).allowSimulatedLinkPreview,
    ).toBe(false);

    expect(
      resolveEmailProviderConfig(
        parseEnv(
          validEnv({
            ...DEMO_BASE,
            EMAIL_PROVIDER: "simulated",
            EMAIL_SIMULATION_SHOW_LINKS: "true",
          }),
        ),
      ).allowSimulatedLinkPreview,
    ).toBe(true);

    expect(
      resolveEmailProviderConfig(
        parseEnv(
          validEnv({
            APP_ENV: "selfhost",
            EMAIL_PROVIDER: "simulated",
            EMAIL_SIMULATION_SHOW_LINKS: "true",
          }),
        ),
      ).allowSimulatedLinkPreview,
    ).toBe(false);
  });

  it("menolak nama provider yang tidak dikenal tanpa membocorkan nilai", () => {
    const names = expectEnvError({
      EMAIL_PROVIDER: "smtp-palsu-rahasia",
    });
    expect(names).toContain("EMAIL_PROVIDER");
  });
});

function expectEnvError(
  overrides: Record<string, string | undefined>,
): string[] {
  try {
    parseEnv(validEnv(overrides));
    throw new Error("seharusnya gagal");
  } catch (error) {
    expect(error).toBeInstanceOf(EnvValidationError);
    const envError = error as EnvValidationError;
    for (const value of Object.values(overrides)) {
      if (value && value.length >= 8) {
        expect(envError.message).not.toContain(value);
      }
    }
    return envError.variableNames;
  }
}
