import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { getMigrationDatabaseUrl } from "../src/lib/env";
import { loadEnvFiles } from "../src/lib/load-env-files";
import { createPostgresClient } from "../src/db/client";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(projectRoot);

async function main(): Promise<void> {
  loadEnvFiles(projectRoot);

  let connectionString: string;
  try {
    connectionString = getMigrationDatabaseUrl();
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Environment tidak valid.";
    console.error(message);
    process.exitCode = 1;
    return;
  }

  const client = createPostgresClient(connectionString);
  const db = drizzle(client);

  try {
    await migrate(db, { migrationsFolder: resolve(projectRoot, "drizzle") });
    console.log("Migration selesai.");
  } catch (error) {
    console.error("Migration gagal:", sanitizeMigrationError(error));
    process.exitCode = 1;
  } finally {
    await client.end({ timeout: 5 });
  }
}

function sanitizeMigrationError(error: unknown): string {
  const raw =
    error instanceof Error ? error.message : "kesalahan tidak dikenal";
  return raw
    .replace(/postgres(?:ql)?:\/\/[^\s]+/gi, "[url disembunyikan]")
    .replace(/(password|pwd)=([^\s]+)/gi, "$1=[disembunyikan]");
}

void main();
