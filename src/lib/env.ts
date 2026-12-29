import { z } from "zod";

const APP_ENVS = ["local", "test", "demo", "selfhost"] as const;

const EXAMPLE_PLACEHOLDER_SECRETS = new Set([
  "ganti-dengan-string-acak-minimal-32-karakter",
]);

const postgresUrl = z
  .string()
  .min(1)
  .refine(isPostgresUrl, { message: "harus berupa URL PostgreSQL" });

const secretValue = z.string().min(32);

/**
 * Variabel yang wajib saat aplikasi mulai pada US-002.
 * Secret milik story berikutnya (provider email, pembayaran, dll.) belum
 * diwajibkan di sini.
 */
export const envSchema = z
  .object({
    APP_ENV: z.enum(APP_ENVS),
    APP_BASE_URL: z.url(),
    DATABASE_URL: postgresUrl,
    DIRECT_DATABASE_URL: postgresUrl.optional(),
    SESSION_SECRET: secretValue,
    TOKEN_ENCRYPTION_KEY: secretValue,
    CREDENTIALS_ENCRYPTION_KEY: secretValue,
    JOB_RUNNER_SECRET: secretValue,
    LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  })
  .superRefine((value, ctx) => {
    // Placeholder .env.example ditolak di semua lingkungan, termasuk local,
    // agar secret contoh tidak terpakai saat aplikasi mulai.
    for (const key of SECRET_KEYS) {
      if (isPlaceholderSecret(value[key])) {
        ctx.addIssue({
          code: "custom",
          path: [key],
          message: "placeholder tidak diizinkan",
        });
      }
    }
  });

export type AppEnv = z.infer<typeof envSchema>;

const SECRET_KEYS = [
  "SESSION_SECRET",
  "TOKEN_ENCRYPTION_KEY",
  "CREDENTIALS_ENCRYPTION_KEY",
  "JOB_RUNNER_SECRET",
] as const;

export class EnvValidationError extends Error {
  readonly variableNames: string[];

  constructor(variableNames: string[]) {
    super(formatEnvError(variableNames));
    this.name = "EnvValidationError";
    this.variableNames = variableNames;
  }
}

let cachedEnv: AppEnv | undefined;

export function parseEnv(
  source: Record<string, string | undefined> = process.env,
): AppEnv {
  const result = envSchema.safeParse(normalizeEnvSource(source));
  if (!result.success) {
    throw new EnvValidationError(collectVariableNames(result.error));
  }
  return result.data;
}

export function loadEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = parseEnv(process.env);
  }
  return cachedEnv;
}

export function resetEnvCache(): void {
  cachedEnv = undefined;
}

export function formatEnvError(variableNames: string[]): string {
  const uniqueNames = [...new Set(variableNames)].sort();
  if (uniqueNames.length === 0) {
    return "Environment tidak valid.";
  }
  return `Environment tidak valid. Periksa variabel: ${uniqueNames.join(", ")}.`;
}

export function getMigrationDatabaseUrl(
  source: Record<string, string | undefined> = process.env,
): string {
  const direct = emptyToUndefined(source.DIRECT_DATABASE_URL);
  const pooled = emptyToUndefined(source.DATABASE_URL);

  if (direct) {
    if (!isPostgresUrl(direct)) {
      throw new EnvValidationError(["DIRECT_DATABASE_URL"]);
    }
    return direct;
  }

  if (source.DIRECT_DATABASE_URL !== undefined && direct === undefined) {
    // Nilai direct ada tetapi kosong: jangan diam-diam memakai URL lain
    // jika DATABASE_URL juga kosong.
    if (!pooled) {
      throw new EnvValidationError(["DIRECT_DATABASE_URL", "DATABASE_URL"]);
    }
  }

  if (!pooled) {
    throw new EnvValidationError(["DATABASE_URL"]);
  }

  if (!isPostgresUrl(pooled)) {
    throw new EnvValidationError(["DATABASE_URL"]);
  }

  return pooled;
}

export function isPlaceholderSecret(value: string): boolean {
  return (
    EXAMPLE_PLACEHOLDER_SECRETS.has(value) ||
    value.startsWith("ganti-") ||
    value.includes("ganti-dengan-string-acak")
  );
}

function normalizeEnvSource(
  source: Record<string, string | undefined>,
): Record<string, string | undefined> {
  return {
    APP_ENV: emptyToUndefined(source.APP_ENV),
    APP_BASE_URL: emptyToUndefined(source.APP_BASE_URL),
    DATABASE_URL: emptyToUndefined(source.DATABASE_URL),
    DIRECT_DATABASE_URL: emptyToUndefined(source.DIRECT_DATABASE_URL),
    SESSION_SECRET: emptyToUndefined(source.SESSION_SECRET),
    TOKEN_ENCRYPTION_KEY: emptyToUndefined(source.TOKEN_ENCRYPTION_KEY),
    CREDENTIALS_ENCRYPTION_KEY: emptyToUndefined(
      source.CREDENTIALS_ENCRYPTION_KEY,
    ),
    JOB_RUNNER_SECRET: emptyToUndefined(source.JOB_RUNNER_SECRET),
    LOG_LEVEL: emptyToUndefined(source.LOG_LEVEL),
  };
}

function collectVariableNames(error: z.ZodError): string[] {
  const names = error.issues
    .map((issue) => issue.path[0])
    .filter((name): name is string => typeof name === "string");
  return [...new Set(names)];
}

function emptyToUndefined(value: string | undefined): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

function isPostgresUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "postgres:" || url.protocol === "postgresql:";
  } catch {
    return false;
  }
}
