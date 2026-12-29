import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import {
  EnvValidationError,
  getMigrationDatabaseUrl,
  isLocalDatabaseHost,
} from "../src/lib/env";
import { loadEnvFiles } from "../src/lib/load-env-files";
import { sanitizeMigrationError } from "../src/lib/sanitize-migration-error";
import { createPostgresClient } from "../src/db/client";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(projectRoot);

let activeConnectionString: string | undefined;

async function main(): Promise<void> {
  loadEnvFiles(projectRoot);

  let connectionString: string | undefined;
  let client: ReturnType<typeof createPostgresClient> | undefined;

  try {
    if (process.argv.includes("--test")) {
      connectionString = await prepareTestDatabaseUrl();
    } else {
      connectionString = getMigrationDatabaseUrl();
    }
    activeConnectionString = connectionString;
    client = createPostgresClient(connectionString, { max: 1 });
    const db = drizzle(client);
    await migrate(db, { migrationsFolder: resolve(projectRoot, "drizzle") });
    console.log("Migration selesai.");
  } catch (error) {
    if (connectionString === undefined) {
      const message =
        error instanceof Error ? error.message : "Environment tidak valid.";
      console.error(message);
    } else {
      console.error(
        "Migration gagal:",
        sanitizeMigrationError(error, connectionString),
      );
    }
    process.exitCode = 1;
  } finally {
    if (client) {
      try {
        await client.end({ timeout: 5 });
      } catch (error) {
        console.error(
          "Gagal menutup koneksi migration:",
          sanitizeMigrationError(error, connectionString),
        );
        process.exitCode = 1;
      }
    }
  }
}

async function prepareTestDatabaseUrl(): Promise<string> {
  const testUrl = process.env.TEST_DATABASE_URL?.trim();
  if (!testUrl) {
    throw new EnvValidationError(["TEST_DATABASE_URL"]);
  }

  process.env.DATABASE_URL = testUrl;
  process.env.DIRECT_DATABASE_URL = testUrl;
  const connectionString = getMigrationDatabaseUrl();

  const parsed = new URL(connectionString);
  const databaseName = parsed.pathname.replace(/^\//, "");
  if (!databaseName.includes("test")) {
    throw new Error(
      "TEST_DATABASE_URL harus menunjuk database yang namanya memuat 'test'.",
    );
  }
  if (!isLocalDatabaseHost(parsed.hostname)) {
    throw new Error("TEST_DATABASE_URL harus memakai host lokal.");
  }
  if (!/^[a-z_][a-z0-9_]*$/.test(databaseName)) {
    throw new Error("Nama database test tidak valid.");
  }

  const adminUrl = new URL(connectionString);
  adminUrl.pathname = "/postgres";
  const admin = createPostgresClient(adminUrl.toString(), { max: 1 });
  try {
    const existing = await admin<{ exists: boolean }[]>`
      select exists(
        select 1 from pg_database where datname = ${databaseName}
      ) as exists
    `;
    if (!existing[0]?.exists) {
      await admin.unsafe(`CREATE DATABASE "${databaseName}"`);
    }
  } finally {
    await admin.end({ timeout: 5 });
  }

  return connectionString;
}

void main().catch((error: unknown) => {
  console.error(
    "Migration gagal:",
    sanitizeMigrationError(error, activeConnectionString),
  );
  process.exitCode = 1;
});
