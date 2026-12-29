import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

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

    const contents = readFileSync(filePath, "utf8");
    for (const rawLine of contents.split(/\r?\n/)) {
      const line = rawLine.trim().replace(/^export\s+/, "");
      if (line.length === 0 || line.startsWith("#")) {
        continue;
      }

      const separator = line.indexOf("=");
      if (separator <= 0) {
        continue;
      }

      const key = line.slice(0, separator).trim();
      if (key.length === 0 || process.env[key] !== undefined) {
        continue;
      }

      process.env[key] = unquote(line.slice(separator + 1).trim());
    }
  }
}

function unquote(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  return value;
}
