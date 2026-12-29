import { isIP } from "node:net";
import { checkServerIdentity } from "node:tls";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import {
  isLocalDatabaseHost,
  loadEnv,
  normalizeCaCert,
  normalizeHostname,
  resolveDatabaseCaCert,
} from "../lib/env";

type SqlClient = ReturnType<typeof postgres>;
type SqlOptions = NonNullable<Parameters<typeof postgres>[1]>;

export type PostgresSslOptions = {
  rejectUnauthorized: true;
  ca?: string;
  servername?: string;
  checkServerIdentity?: (
    hostname: string,
    cert: Parameters<typeof checkServerIdentity>[1],
  ) => Error | undefined;
};

const globalForDb = globalThis as typeof globalThis & {
  postgresClient?: SqlClient;
};

export function createPostgresClient(
  connectionString: string,
  overrides: { max?: number; caCert?: string; connectTimeout?: number } = {},
): SqlClient {
  const options: SqlOptions = {
    max: overrides.max ?? readPoolMax(),
    // Pooler transaksi Supabase tidak mendukung prepared statements.
    prepare: false,
    onnotice: () => undefined,
    connect_timeout: overrides.connectTimeout ?? 5,
  };

  const ssl = sslOptions(
    connectionString,
    overrides.caCert ?? resolveDatabaseCaCert(),
  );
  // ssl: false harus eksplisit. Jika kunci ssl dihilangkan, PGSSL atau
  // sslmode di URL dapat memaksa TLS tanpa verifikasi.
  options.ssl = ssl;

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
): PostgresSslOptions | false {
  try {
    const url = new URL(connectionString);
    const sslmode = url.searchParams.get("sslmode");
    const ca = caCert ? normalizeCaCert(caCert) : undefined;
    const host = normalizeHostname(url.hostname);
    const local = isLocalDatabaseHost(url.hostname);

    if (local && (sslmode === null || sslmode === "disable")) {
      return false;
    }

    // Selalu verifikasi sertifikat, termasuk untuk sslmode=require.
    const options: PostgresSslOptions = ca
      ? { rejectUnauthorized: true, ca }
      : { rejectUnauthorized: true };

    // verify-ca memverifikasi rantai CA tanpa mencocokkan nama host.
    if (sslmode === "verify-ca") {
      options.checkServerIdentity = () => undefined;
      if (!isIP(host)) {
        options.servername = host;
      }
      return options;
    }

    // verify-full: cocokkan sertifikat ke host URL, termasuk alamat IP.
    // Jangan biarkan servername jatuh ke localhost.
    if (!isIP(host)) {
      options.servername = host;
    }
    options.checkServerIdentity = (_hostname, cert) =>
      checkServerIdentity(host, cert);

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
