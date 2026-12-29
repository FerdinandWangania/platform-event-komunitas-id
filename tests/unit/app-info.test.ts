import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { APP_NAME, HOME_HEADING, HOME_INTRO } from "@/lib/app-info";

describe("konstanta aplikasi", () => {
  it("menyimpan nama produk dan copy halaman awal", () => {
    expect(APP_NAME).toBe("Platform Event Komunitas Indonesia");
    expect(HOME_HEADING.length).toBeGreaterThan(0);
    expect(HOME_INTRO).toMatch(/Indonesia/);
  });
});

describe("konfigurasi environment", () => {
  it("mengabaikan file .env di Git, kecuali .env.example", () => {
    const gitignore = readFileSync(".gitignore", "utf8");
    expect(gitignore).toMatch(/^\.env\*$/m);
    expect(gitignore).toMatch(/^!\.env\.example$/m);

    const example = readFileSync(".env.example", "utf8");
    expect(example).not.toMatch(/sk_live|AKIA|BEGIN PRIVATE KEY/i);
  });
});
