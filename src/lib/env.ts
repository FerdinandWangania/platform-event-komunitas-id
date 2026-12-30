import { X509Certificate } from "node:crypto";
import { readFileSync } from "node:fs";
import { z } from "zod";

const APP_ENVS = ["local", "test", "demo", "selfhost"] as const;
const EMAIL_PROVIDER_NAMES = ["resend", "smtp", "simulated"] as const;
const LOCAL_SMTP_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "mailpit"]);
const EMAIL_ADDRESS_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

const PAYMENT_MODES = ["sandbox", "production", "live"] as const;

const PUBLIC_SECRET_KEY_PATTERN =
  /^NEXT_PUBLIC_.*(SECRET|PASSWORD|TOKEN|KEY|DATABASE|PRIVATE|CREDENTIAL)/i;

/** Mode libpq yang diterima, peka huruf besar-kecil. */
const SSL_MODES = [
  "disable",
  "allow",
  "prefer",
  "require",
  "verify-ca",
  "verify-full",
] as const;

const EXAMPLE_PLACEHOLDER_SECRETS = new Set([
  "ganti-dengan-string-acak-minimal-32-karakter",
]);

const EXAMPLE_PLACEHOLDER_DB_PASSWORDS = new Set([
  "ganti-password-lokal",
  "placeholder-password-database",
]);
const EXAMPLE_PLACEHOLDER_API_KEYS = new Set([
  "re_xxxxxxxxx",
  "re_placeholder",
]);

const LOCAL_DATABASE_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "db"]);

const postgresUrl = z
  .string()
  .min(1)
  .refine(isPostgresUrl, { message: "harus berupa URL PostgreSQL" })
  .refine(hasSafeSslQuery, { message: "parameter TLS tidak valid" });

const secretValue = z.string().min(32);
const emailFrom = z
  .string()
  .trim()
  .min(1)
  .max(320)
  .refine(isValidEmailFrom, { message: "format pengirim email tidak valid" });
const booleanString = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true");

const httpUrl = z
  .url()
  .refine(isHttpUrl, { message: "harus berupa URL http atau https" });

/**
 * Variabel yang wajib saat aplikasi mulai pada US-002.
 * Secret milik story berikutnya (provider email, pembayaran, dll.) belum
 * diwajibkan di sini.
 */
export const envSchema = z
  .object({
    APP_ENV: z.enum(APP_ENVS),
    APP_BASE_URL: httpUrl,
    DATABASE_URL: postgresUrl,
    DIRECT_DATABASE_URL: postgresUrl.optional(),
    DATABASE_CA_CERT: z
      .string()
      .refine(isPemCertificate, { message: "harus berupa sertifikat PEM" })
      .optional(),
    DATABASE_CA_CERT_PATH: z.string().min(1).optional(),
    DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(20).optional(),
    SESSION_SECRET: secretValue,
    TOKEN_ENCRYPTION_KEY: secretValue,
    CREDENTIALS_ENCRYPTION_KEY: secretValue,
    JOB_RUNNER_SECRET: secretValue,
    LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
    TRUSTED_PROXY: z
      .enum(["true", "false"])
      .default("false")
      .transform((value) => value === "true"),
    TRUSTED_PROXY_HOPS: z.coerce.number().int().min(1).max(5).default(1),
    PAYMENT_MODE: z.enum(PAYMENT_MODES).default("sandbox"),
    EMAIL_PROVIDER: z.enum(EMAIL_PROVIDER_NAMES).default("simulated"),
    EMAIL_FROM: emailFrom.optional(),
    RESEND_API_KEY: z.string().trim().min(8).max(512).optional(),
    SMTP_HOST: z.string().trim().min(1).max(255).default("localhost"),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(1025),
    SMTP_SECURE: booleanString,
    SMTP_USER: z.string().trim().min(1).max(255).optional(),
    SMTP_PASSWORD: z.string().trim().min(1).max(1024).optional(),
    EMAIL_SIMULATION_SHOW_LINKS: booleanString,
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

    if (value.RESEND_API_KEY && isPlaceholderSecret(value.RESEND_API_KEY)) {
      ctx.addIssue({
        code: "custom",
        path: ["RESEND_API_KEY"],
        message: "placeholder tidak diizinkan",
      });
    }
    if (value.EMAIL_PROVIDER === "resend") {
      if (!value.RESEND_API_KEY) {
        ctx.addIssue({
          code: "custom",
          path: ["RESEND_API_KEY"],
          message: "wajib untuk provider resend",
        });
      }
      if (!value.EMAIL_FROM) {
        ctx.addIssue({
          code: "custom",
          path: ["EMAIL_FROM"],
          message: "wajib untuk provider resend",
        });
      }
    }
    if (value.EMAIL_PROVIDER === "smtp") {
      if (Boolean(value.SMTP_USER) !== Boolean(value.SMTP_PASSWORD)) {
        const missingKey = value.SMTP_USER ? "SMTP_PASSWORD" : "SMTP_USER";
        ctx.addIssue({
          code: "custom",
          path: [missingKey],
          message: "harus diisi berpasangan",
        });
      }
      if (
        value.SMTP_USER &&
        !value.SMTP_SECURE &&
        isLocalSmtpHost(value.SMTP_HOST)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["SMTP_SECURE"],
          message: "kredensial SMTP lokal membutuhkan TLS",
        });
      }
    }

    if (value.APP_ENV !== "local" && value.APP_ENV !== "test") {
      for (const key of ["DATABASE_URL", "DIRECT_DATABASE_URL"] as const) {
        const url = value[key];
        if (url && isPlaceholderDatabasePassword(databasePassword(url))) {
          ctx.addIssue({
            code: "custom",
            path: [key],
            message: "password placeholder tidak diizinkan",
          });
        }
      }
    }

    if (value.DATABASE_CA_CERT && value.DATABASE_CA_CERT_PATH) {
      ctx.addIssue({
        code: "custom",
        path: ["DATABASE_CA_CERT"],
        message: "pilih salah satu sumber sertifikat CA",
      });
      ctx.addIssue({
        code: "custom",
        path: ["DATABASE_CA_CERT_PATH"],
        message: "pilih salah satu sumber sertifikat CA",
      });
    }

    for (const key of ["DATABASE_URL", "DIRECT_DATABASE_URL"] as const) {
      const url = value[key];
      if (!url) {
        continue;
      }
      if (!hasAllowedSslMode(url)) {
        ctx.addIssue({
          code: "custom",
          path: [key],
          message: "sslmode tidak diizinkan",
        });
      }
      // Host remote selalu wajib TLS terverifikasi, di semua APP_ENV.
      if (isRemoteDatabase(url) && !hasVerifiedTls(url)) {
        ctx.addIssue({
          code: "custom",
          path: [key],
          message: "database remote wajib TLS terverifikasi",
        });
      }
    }

    if (value.APP_ENV === "demo") {
      if (!isHttpsUrl(value.APP_BASE_URL)) {
        ctx.addIssue({
          code: "custom",
          path: ["APP_BASE_URL"],
          message: "demo publik wajib HTTPS",
        });
      }
      if (!value.TRUSTED_PROXY) {
        ctx.addIssue({
          code: "custom",
          path: ["TRUSTED_PROXY"],
          message: "demo di Vercel wajib mempercayai proxy",
        });
      }
      if (value.TRUSTED_PROXY_HOPS !== 1) {
        ctx.addIssue({
          code: "custom",
          path: ["TRUSTED_PROXY_HOPS"],
          message: "Vercel memakai satu hop proxy",
        });
      }
      if (
        value.PAYMENT_MODE === "production" ||
        value.PAYMENT_MODE === "live"
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["PAYMENT_MODE"],
          message: "demo publik hanya menerima sandbox",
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
  if (emptyToUndefined(source.PGSSLMODE)) {
    throw new EnvValidationError(["PGSSLMODE"]);
  }

  const publicSecretNames = collectPublicSecretNames(source);
  if (publicSecretNames.length > 0) {
    throw new EnvValidationError(publicSecretNames);
  }

  const result = envSchema.safeParse(normalizeEnvSource(source));
  if (!result.success) {
    throw new EnvValidationError(collectVariableNames(result.error));
  }

  const caCert = resolveDatabaseCaCert(source);
  return {
    ...result.data,
    DATABASE_CA_CERT: caCert,
  };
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
  if (emptyToUndefined(source.PGSSLMODE)) {
    throw new EnvValidationError(["PGSSLMODE"]);
  }

  const direct = emptyToUndefined(source.DIRECT_DATABASE_URL);
  const pooled = emptyToUndefined(source.DATABASE_URL);

  if (direct) {
    assertMigrationDatabaseUrl(direct, "DIRECT_DATABASE_URL", source.APP_ENV);
    return direct;
  }

  if (source.DIRECT_DATABASE_URL !== undefined && direct === undefined) {
    if (!pooled) {
      throw new EnvValidationError(["DIRECT_DATABASE_URL", "DATABASE_URL"]);
    }
  }

  if (!pooled) {
    throw new EnvValidationError(["DATABASE_URL"]);
  }

  assertMigrationDatabaseUrl(pooled, "DATABASE_URL", source.APP_ENV);
  return pooled;
}

export function isPlaceholderSecret(value: string): boolean {
  return (
    EXAMPLE_PLACEHOLDER_SECRETS.has(value) ||
    EXAMPLE_PLACEHOLDER_API_KEYS.has(value) ||
    value.startsWith("ganti-") ||
    value.includes("ganti-dengan-string-acak")
  );
}

export function normalizeCaCert(value: string): string {
  return value.replaceAll("\\n", "\n").trim();
}

export function resolveDatabaseCaCert(
  source: Record<string, string | undefined> = process.env,
): string | undefined {
  const pem = emptyToUndefined(source.DATABASE_CA_CERT);
  const path = emptyToUndefined(source.DATABASE_CA_CERT_PATH);

  if (pem && path) {
    throw new EnvValidationError(["DATABASE_CA_CERT", "DATABASE_CA_CERT_PATH"]);
  }

  if (pem) {
    const normalized = normalizeCaCert(pem);
    if (!isPemCertificate(normalized)) {
      throw new EnvValidationError(["DATABASE_CA_CERT"]);
    }
    return normalized;
  }

  if (!path) {
    return undefined;
  }

  try {
    const contents = normalizeCaCert(
      readFileSync(/* turbopackIgnore: true */ path, "utf8"),
    );
    if (!isPemCertificate(contents)) {
      throw new EnvValidationError(["DATABASE_CA_CERT_PATH"]);
    }
    return contents;
  } catch (error) {
    if (error instanceof EnvValidationError) {
      throw error;
    }
    throw new EnvValidationError(["DATABASE_CA_CERT_PATH"]);
  }
}

export function normalizeHostname(hostname: string): string {
  const trimmed = hostname.replace(/\.+$/, "").toLowerCase();
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

export function isPlaceholderDatabasePassword(password: string): boolean {
  return (
    EXAMPLE_PLACEHOLDER_DB_PASSWORDS.has(password) ||
    password.startsWith("placeholder-") ||
    password.startsWith("ganti-password-")
  );
}

export function isLocalDatabaseHost(hostname: string): boolean {
  return LOCAL_DATABASE_HOSTS.has(normalizeHostname(hostname));
}

export function isLocalSmtpHost(hostname: string): boolean {
  return LOCAL_SMTP_HOSTS.has(normalizeHostname(hostname));
}

function assertMigrationDatabaseUrl(
  url: string,
  key: string,
  appEnv: string | undefined,
): void {
  const envName = appEnv?.trim();
  if (
    !isPostgresUrl(url) ||
    !hasSafeSslQuery(url) ||
    !hasAllowedSslMode(url) ||
    (isRemoteDatabase(url) && !hasVerifiedTls(url)) ||
    (envName !== "local" &&
      envName !== "test" &&
      isPlaceholderDatabasePassword(databasePassword(url)))
  ) {
    throw new EnvValidationError([key]);
  }
}

function normalizeEnvSource(
  source: Record<string, string | undefined>,
): Record<string, string | undefined> {
  const ca = emptyToUndefined(source.DATABASE_CA_CERT);
  return {
    APP_ENV: emptyToUndefined(source.APP_ENV),
    APP_BASE_URL: emptyToUndefined(source.APP_BASE_URL),
    DATABASE_URL: emptyToUndefined(source.DATABASE_URL),
    DIRECT_DATABASE_URL: emptyToUndefined(source.DIRECT_DATABASE_URL),
    DATABASE_CA_CERT: ca ? normalizeCaCert(ca) : undefined,
    DATABASE_CA_CERT_PATH: emptyToUndefined(source.DATABASE_CA_CERT_PATH),
    DATABASE_POOL_MAX: emptyToUndefined(source.DATABASE_POOL_MAX),
    SESSION_SECRET: emptyToUndefined(source.SESSION_SECRET),
    TOKEN_ENCRYPTION_KEY: emptyToUndefined(source.TOKEN_ENCRYPTION_KEY),
    CREDENTIALS_ENCRYPTION_KEY: emptyToUndefined(
      source.CREDENTIALS_ENCRYPTION_KEY,
    ),
    JOB_RUNNER_SECRET: emptyToUndefined(source.JOB_RUNNER_SECRET),
    LOG_LEVEL: emptyToUndefined(source.LOG_LEVEL),
    TRUSTED_PROXY: emptyToUndefined(source.TRUSTED_PROXY),
    TRUSTED_PROXY_HOPS: emptyToUndefined(source.TRUSTED_PROXY_HOPS),
    PAYMENT_MODE: emptyToUndefined(source.PAYMENT_MODE),
    EMAIL_PROVIDER: emptyToUndefined(source.EMAIL_PROVIDER),
    EMAIL_FROM: emptyToUndefined(source.EMAIL_FROM),
    RESEND_API_KEY: emptyToUndefined(source.RESEND_API_KEY),
    SMTP_HOST: emptyToUndefined(source.SMTP_HOST),
    SMTP_PORT: emptyToUndefined(source.SMTP_PORT),
    SMTP_SECURE: emptyToUndefined(source.SMTP_SECURE),
    SMTP_USER: emptyToUndefined(source.SMTP_USER),
    SMTP_PASSWORD: emptyToUndefined(source.SMTP_PASSWORD),
    EMAIL_SIMULATION_SHOW_LINKS: emptyToUndefined(
      source.EMAIL_SIMULATION_SHOW_LINKS,
    ),
  };
}

function collectPublicSecretNames(
  source: Record<string, string | undefined>,
): string[] {
  return Object.keys(source).filter(
    (key) =>
      PUBLIC_SECRET_KEY_PATTERN.test(key) &&
      emptyToUndefined(source[key]) !== undefined,
  );
}

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function isValidEmailFrom(value: string): boolean {
  if (/[\r\n]/.test(value)) {
    return false;
  }
  const bracketed = /^([^<>]+)<([^<>]+)>$/.exec(value);
  if (bracketed) {
    const displayName = bracketed[1]?.trim() ?? "";
    const address = bracketed[2]?.trim() ?? "";
    return displayName.length > 0 && EMAIL_ADDRESS_PATTERN.test(address);
  }
  return EMAIL_ADDRESS_PATTERN.test(value);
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
  if (!value.startsWith("postgres://") && !value.startsWith("postgresql://")) {
    return false;
  }
  try {
    const url = new URL(value);
    return (
      (url.protocol === "postgres:" || url.protocol === "postgresql:") &&
      url.hostname.length > 0
    );
  } catch {
    return false;
  }
}

function hasSafeSslQuery(value: string): boolean {
  try {
    const url = new URL(value);
    if (url.searchParams.has("ssl") || url.searchParams.has("sslrootcert")) {
      return false;
    }

    const keys = [...url.searchParams.keys()];
    if (new Set(keys).size !== keys.length) {
      return false;
    }

    const sslmode = url.searchParams.get("sslmode");
    return (
      sslmode === null || (SSL_MODES as readonly string[]).includes(sslmode)
    );
  } catch {
    return false;
  }
}

function hasAllowedSslMode(value: string): boolean {
  try {
    const sslmode = new URL(value).searchParams.get("sslmode");
    // prefer/allow dapat mengirim startup tanpa TLS. require tidak
    // memverifikasi sertifikat pada klien libpq/postgres.js.
    return (
      sslmode === null ||
      sslmode === "disable" ||
      sslmode === "require" ||
      sslmode === "verify-ca" ||
      sslmode === "verify-full"
    );
  } catch {
    return false;
  }
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isPemCertificate(value: string): boolean {
  const blocks = value
    .split(/(?=-----BEGIN CERTIFICATE-----)/)
    .map((block) => block.trim())
    .filter((block) => block.length > 0);
  if (blocks.length === 0) {
    return false;
  }

  try {
    for (const block of blocks) {
      new X509Certificate(block);
    }
    return true;
  } catch {
    return false;
  }
}

function databasePassword(connectionString: string): string {
  try {
    return decodeURIComponent(new URL(connectionString).password);
  } catch {
    return "";
  }
}

function isRemoteDatabase(connectionString: string): boolean {
  try {
    return !isLocalDatabaseHost(new URL(connectionString).hostname);
  } catch {
    return true;
  }
}

function hasVerifiedTls(connectionString: string): boolean {
  try {
    const sslmode = new URL(connectionString).searchParams.get("sslmode");
    // verify-ca diterima karena rantai sertifikat tetap diverifikasi
    // (rejectUnauthorized: true). verify-full tetap disarankan karena
    // juga memeriksa nama host.
    return sslmode === "verify-full" || sslmode === "verify-ca";
  } catch {
    return false;
  }
}
