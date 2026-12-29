import postgres from "postgres";
import { isLocalDatabaseHost } from "@/lib/env";

const TEST_DB_PREFIX = "platform_event_test_";

export function requireTestDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL?.trim();
  if (!url) {
    throw new Error(
      "TEST_DATABASE_URL wajib diisi untuk integration test. Jangan memakai DATABASE_URL pengembangan.",
    );
  }
  return url;
}

export function assertTestDatabaseUrl(connectionString: string): void {
  assertDestructiveTestGuard(connectionString);
  const databaseName = databaseNameFromUrl(connectionString);
  if (!databaseName.includes("test")) {
    throw new Error(
      `Menolak database '${databaseName}'. Nama database test harus memuat 'test'.`,
    );
  }
}

export function requireDatabaseUrl(): string {
  return requireTestDatabaseUrl();
}

export function databaseNameFromUrl(connectionString: string): string {
  return new URL(connectionString).pathname.replace(/^\//, "");
}

export function urlForDatabase(
  connectionString: string,
  databaseName: string,
): string {
  const url = new URL(connectionString);
  url.pathname = `/${databaseName}`;
  return url.toString();
}

export function adminUrl(connectionString: string): string {
  return urlForDatabase(connectionString, "postgres");
}

export function assertSafeTestDatabaseName(databaseName: string): void {
  if (process.env.APP_ENV !== "test") {
    throw new Error(
      "Menolak mengubah database. Operasi destruktif hanya diizinkan saat APP_ENV=test.",
    );
  }
  if (
    !databaseName.includes("test") ||
    !databaseName.startsWith(TEST_DB_PREFIX)
  ) {
    throw new Error(
      `Menolak mengubah database '${databaseName}'. Nama harus memuat 'test' dan berawalan ${TEST_DB_PREFIX}.`,
    );
  }
}

export function assertDestructiveTestGuard(connectionString: string): void {
  if (process.env.APP_ENV !== "test") {
    throw new Error(
      "Menolak operasi database test. APP_ENV harus bernilai test.",
    );
  }

  let hostname = "";
  try {
    hostname = new URL(connectionString).hostname;
  } catch {
    throw new Error("TEST_DATABASE_URL tidak valid.");
  }

  if (!isLocalDatabaseHost(hostname)) {
    throw new Error(
      "Menolak operasi database test. Host harus lokal (localhost, 127.0.0.1, ::1, atau db).",
    );
  }
}

export async function createEmptyTestDatabase(
  databaseName: string,
): Promise<string> {
  const sourceUrl = requireDatabaseUrl();
  assertDestructiveTestGuard(sourceUrl);
  assertSafeTestDatabaseName(databaseName);
  const sql = postgres(adminUrl(sourceUrl), {
    max: 1,
    prepare: false,
    onnotice: () => undefined,
  });

  try {
    await sql.unsafe(`DROP DATABASE IF EXISTS ${quoteIdent(databaseName)}`);
    await sql.unsafe(`CREATE DATABASE ${quoteIdent(databaseName)}`);
  } finally {
    await sql.end({ timeout: 5 });
  }

  return urlForDatabase(sourceUrl, databaseName);
}

export async function dropTestDatabase(databaseName: string): Promise<void> {
  const sourceUrl = requireDatabaseUrl();
  assertDestructiveTestGuard(sourceUrl);
  assertSafeTestDatabaseName(databaseName);
  const sql = postgres(adminUrl(sourceUrl), {
    max: 1,
    prepare: false,
    onnotice: () => undefined,
  });

  try {
    await sql.unsafe(
      `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '${databaseName.replaceAll("'", "''")}' AND pid <> pg_backend_pid()`,
    );
    await sql.unsafe(`DROP DATABASE IF EXISTS ${quoteIdent(databaseName)}`);
  } finally {
    await sql.end({ timeout: 5 });
  }
}

function quoteIdent(identifier: string): string {
  if (!/^[a-z_][a-z0-9_]*$/.test(identifier)) {
    throw new Error("Nama database test tidak valid.");
  }
  return `"${identifier}"`;
}
