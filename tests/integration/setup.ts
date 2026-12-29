import { loadEnvFiles } from "@/lib/load-env-files";
import {
  assertTestDatabaseUrl,
  requireTestDatabaseUrl,
} from "../helpers/postgres-admin";

// Di CI, jangan muat file env lokal. TEST_DATABASE_URL wajib ada dari
// environment proses; jika tidak, integration test harus gagal, bukan dilewati.
if (process.env.CI !== "true") {
  loadEnvFiles();
}

const configuredAppEnv = process.env.APP_ENV?.trim();
if (configuredAppEnv && configuredAppEnv !== "test") {
  throw new Error(
    "Integration test menolak APP_ENV selain test. Set APP_ENV=test, atau biarkan kosong.",
  );
}
if (!configuredAppEnv) {
  process.env.APP_ENV = "test";
}

const testDatabaseUrl = requireTestDatabaseUrl();
assertTestDatabaseUrl(testDatabaseUrl);

// Aplikasi dan helper transaksi memakai DATABASE_URL. Arahkan ke database test
// agar test tidak menyentuh database pengembangan.
process.env.DATABASE_URL = testDatabaseUrl;
