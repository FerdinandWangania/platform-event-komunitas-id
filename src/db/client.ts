import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { loadEnv } from "../lib/env";

type SqlClient = ReturnType<typeof postgres>;

const globalForDb = globalThis as typeof globalThis & {
  postgresClient?: SqlClient;
};

export function createPostgresClient(connectionString: string): SqlClient {
  return postgres(connectionString, {
    max: 10,
    // Pooler transaksi Supabase tidak mendukung prepared statements.
    prepare: false,
    ssl: sslOptions(connectionString),
    onnotice: () => undefined,
    connect_timeout: 5,
  });
}

export function getSql(): SqlClient {
  if (!globalForDb.postgresClient) {
    const env = loadEnv();
    globalForDb.postgresClient = createPostgresClient(env.DATABASE_URL);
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
): { rejectUnauthorized: boolean } | undefined {
  try {
    const url = new URL(connectionString);
    const sslmode = url.searchParams.get("sslmode");
    const supabaseHost =
      url.hostname.endsWith(".supabase.co") ||
      url.hostname.endsWith(".supabase.com") ||
      url.hostname.includes("pooler.supabase.com");

    if (sslmode === "verify-full" || sslmode === "verify-ca" || supabaseHost) {
      return { rejectUnauthorized: true };
    }

    // libpq sslmode=require hanya mengenkripsi, tanpa memverifikasi sertifikat.
    if (sslmode === "require") {
      return { rejectUnauthorized: false };
    }

    return undefined;
  } catch {
    return undefined;
  }
}
