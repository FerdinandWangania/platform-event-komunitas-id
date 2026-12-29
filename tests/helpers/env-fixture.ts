export const CANARY_TOKEN = "CANARY_TOKEN_7F3A";

export function validEnv(
  overrides: Record<string, string | undefined> = {},
): Record<string, string | undefined> {
  return {
    APP_ENV: "test",
    APP_BASE_URL: "http://localhost:3000",
    DATABASE_URL:
      "postgresql://platform:contoh-password@localhost:5432/platform_event_test",
    DIRECT_DATABASE_URL:
      "postgresql://platform:contoh-password@localhost:5432/platform_event_test",
    SESSION_SECRET: "a".repeat(32),
    TOKEN_ENCRYPTION_KEY: "b".repeat(32),
    CREDENTIALS_ENCRYPTION_KEY: "c".repeat(32),
    JOB_RUNNER_SECRET: "d".repeat(32),
    ...overrides,
  };
}

export const REQUIRED_ENV_KEYS = [
  "APP_ENV",
  "APP_BASE_URL",
  "DATABASE_URL",
  "SESSION_SECRET",
  "TOKEN_ENCRYPTION_KEY",
  "CREDENTIALS_ENCRYPTION_KEY",
  "JOB_RUNNER_SECRET",
] as const;
