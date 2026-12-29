import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseEnv } from "node:util";

/**
 * Muat `.env.local` lalu `.env` untuk skrip Node (migrate, drizzle-kit).
 * Next.js sudah memuat file ini sendiri. Nilai yang sudah ada di process.env
 * tidak ditimpa.
 */
export function loadEnvFiles(cwd = process.cwd()): void {
  for (const fileName of [".env.local", ".env"]) {
    const filePath = resolve(cwd, fileName);
    if (!existsSync(filePath)) {
      continue;
    }

    const parsed = parseEnv(readFileSync(filePath, "utf8"));
    for (const [key, value] of Object.entries(parsed)) {
      if (process.env[key] === undefined && value !== undefined) {
        process.env[key] = value;
      }
    }
  }
}
