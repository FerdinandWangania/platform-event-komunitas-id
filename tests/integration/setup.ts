import { loadEnvFiles } from "@/lib/load-env-files";

// Di CI, jangan muat file env lokal. DATABASE_URL wajib ada dari environment
// proses; jika tidak, integration test harus gagal, bukan dilewati.
if (process.env.CI !== "true") {
  loadEnvFiles();
}

if (!process.env.DATABASE_URL?.trim()) {
  throw new Error(
    "DATABASE_URL wajib diisi untuk integration test. Database yang tidak tersedia harus membuat test gagal.",
  );
}
