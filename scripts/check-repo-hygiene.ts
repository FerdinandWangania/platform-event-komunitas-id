import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

/**
 * Gagal jika file rahasia atau artefak hosting ikut ter-commit.
 * Dipakai CI. Tidak membaca isi secret.
 */

const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" })
  .split("\n")
  .map((line) => line.trim())
  .filter(Boolean);

const forbidden = tracked.filter((file) => {
  if (file === ".env.example") {
    return false;
  }
  if (file === ".env" || file.startsWith(".env.")) {
    return true;
  }
  if (file === ".vercel" || file.startsWith(".vercel/")) {
    return true;
  }
  return false;
});

if (forbidden.length > 0) {
  console.error("File environment atau hosting tidak boleh di-commit:");
  for (const file of forbidden) {
    console.error(`- ${file}`);
  }
  process.exit(1);
}

const gitignore = readFileSync(".gitignore", "utf8");
if (!/^\.env\*$/m.test(gitignore) || !/^!\.env\.example$/m.test(gitignore)) {
  console.error(".gitignore wajib mengabaikan .env* kecuali .env.example.");
  process.exit(1);
}
if (!/^\.vercel$/m.test(gitignore)) {
  console.error(".gitignore wajib mengabaikan .vercel.");
  process.exit(1);
}

const example = readFileSync(".env.example", "utf8");
if (/^NEXT_PUBLIC_.*(SECRET|PASSWORD|TOKEN|KEY|DATABASE)/im.test(example)) {
  console.error(".env.example tidak boleh memuat secret di NEXT_PUBLIC_.");
  process.exit(1);
}

console.log("Pemeriksaan file environment dan hosting lulus.");
