import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { getMigrationDatabaseUrl } from "../src/lib/env";
import { loadEnvFiles } from "../src/lib/load-env-files";
import { createPostgresClient } from "../src/db/client";

async function main(): Promise<void> {
  loadEnvFiles();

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
    await migrate(db, { migrationsFolder: "./drizzle" });
    console.log("Migration selesai.");
  } catch {
    console.error(
      "Migration gagal. Periksa DATABASE_URL atau DIRECT_DATABASE_URL, lalu coba lagi.",
    );
    process.exitCode = 1;
  } finally {
    await client.end({ timeout: 5 });
  }
}

void main();
