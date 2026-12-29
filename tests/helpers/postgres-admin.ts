import postgres from "postgres";

const TEST_DB_PREFIX = "platform_event_qa_";

export function requireDatabaseUrl(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error("DATABASE_URL wajib diisi untuk integration test.");
  }
  return url;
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
  if (!databaseName.startsWith(TEST_DB_PREFIX)) {
    throw new Error(
      `Menolak mengubah database '${databaseName}'. Hanya nama berawalan ${TEST_DB_PREFIX} yang boleh dibuat atau dihapus oleh test.`,
    );
  }
}

export async function createEmptyTestDatabase(
  databaseName: string,
): Promise<string> {
  assertSafeTestDatabaseName(databaseName);
  const sourceUrl = requireDatabaseUrl();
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
  assertSafeTestDatabaseName(databaseName);
  const sql = postgres(adminUrl(requireDatabaseUrl()), {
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
