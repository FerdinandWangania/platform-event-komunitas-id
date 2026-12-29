import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { getMigrationDatabaseUrl } from "../src/lib/env";
import { loadEnvFiles } from "../src/lib/load-env-files";
import { sanitizeMigrationError } from "../src/lib/sanitize-migration-error";
import { createPostgresClient } from "../src/db/client";

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(projectRoot);

async function main(): Promise<void> {
  loadEnvFiles(projectRoot);

  let connectionString: string | undefined;
  let client: ReturnType<typeof createPostgresClient> | undefined;

  try {
    connectionString = getMigrationDatabaseUrl();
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

void main().catch((error: unknown) => {
  console.error("Migration gagal:", sanitizeMigrationError(error));
  process.exitCode = 1;
});
