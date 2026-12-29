import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import {
  isLocalDatabaseHost,
  loadEnv,
  normalizeCaCert,
  resolveDatabaseCaCert,
} from "../lib/env";

type SqlClient = ReturnType<typeof postgres>;
type SqlOptions = NonNullable<Parameters<typeof postgres>[1]>;

export type PostgresSslOptions = {
  rejectUnauthorized: true;
  ca?: string;
  checkServerIdentity?: () => undefined;
};

const globalForDb = globalThis as typeof globalThis & {
  postgresClient?: SqlClient;
};

export function createPostgresClient(
  connectionString: string,
  overrides: { max?: number; caCert?: string } = {},
): SqlClient {
  const options: SqlOptions = {
    max: overrides.max ?? readPoolMax(),
    // Pooler transaksi Supabase tidak mendukung prepared statements.
    prepare: false,
    onnotice: () => undefined,
    connect_timeout: 5,
  };

  const ssl = sslOptions(
    connectionString,
    overrides.caCert ?? resolveDatabaseCaCert(),
  );
  if (ssl) {
    options.ssl = ssl;
  }

  return postgres(connectionString, options);
}

export function getSql(): SqlClient {
  if (!globalForDb.postgresClient) {
    const env = loadEnv();
    globalForDb.postgresClient = createPostgresClient(env.DATABASE_URL, {
      max: env.DATABASE_POOL_MAX,
      caCert: env.DATABASE_CA_CERT,
    });
  }
  return globalForDb.postgresClient;
}

export function getDb() {
  return drizzle(getSql());
}

export async function closeDb(): Promise<void> {
  if (!globalForDb.postgresClient) {
    return;
  }

  const client = globalForDb.postgresClient;
  try {
    await client.end({ timeout: 5 });
  } finally {
    globalForDb.postgresClient = undefined;
  }
}

export function sslOptions(
  connectionString: string,
  caCert?: string,
): PostgresSslOptions | undefined {
  try {
    const url = new URL(connectionString);
    const sslmode = url.searchParams.get("sslmode");
    const ca = caCert ? normalizeCaCert(caCert) : undefined;
    const local = isLocalDatabaseHost(url.hostname);

    if (local && (sslmode === null || sslmode === "disable")) {
      return undefined;
    }

    // Selalu verifikasi sertifikat, termasuk untuk sslmode=require.
    const options: PostgresSslOptions = ca
      ? { rejectUnauthorized: true, ca }
      : { rejectUnauthorized: true };

    // verify-ca memverifikasi rantai CA tanpa mencocokkan nama host.
    if (sslmode === "verify-ca") {
      options.checkServerIdentity = () => undefined;
    }

    return options;
  } catch {
    return { rejectUnauthorized: true };
  }
}

function readPoolMax(): number {
  const raw = process.env.DATABASE_POOL_MAX?.trim();
  if (!raw) {
    // Default kecil untuk instance serverless, sesuai ARD bagian 17.
    return 3;
  }
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 3;
}
