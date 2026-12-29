import { defineConfig } from "drizzle-kit";
import { loadEnvFiles } from "./src/lib/load-env-files";

loadEnvFiles();

// drizzle-kit generate hanya membandingkan schema dengan folder migration.
// Perintah ini tidak memakai kebijakan TLS aplikasi (sslmode terverifikasi,
// DATABASE_CA_CERT, atau DATABASE_CA_CERT_PATH). Jangan memakai drizzle-kit
// untuk koneksi ke database remote atau production.
const migrationUrl =
  process.env.DIRECT_DATABASE_URL?.trim() ||
  process.env.DATABASE_URL?.trim() ||
  "postgresql://127.0.0.1:5432/platform_event";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: {
    url: migrationUrl,
  },
  strict: true,
  verbose: true,
});
