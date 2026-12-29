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

const testDatabaseUrl = requireTestDatabaseUrl();

// Suite ini adalah lingkungan test. Guard destruktif mensyaratkan APP_ENV=test.
process.env.APP_ENV = "test";
assertTestDatabaseUrl(testDatabaseUrl);

// Aplikasi dan helper transaksi memakai DATABASE_URL. Arahkan ke database test
// agar test tidak menyentuh database pengembangan.
process.env.DATABASE_URL = testDatabaseUrl;
