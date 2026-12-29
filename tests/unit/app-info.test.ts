import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { APP_NAME, HOME_HEADING, HOME_INTRO } from "@/lib/app-info";
import { identityService } from "@/modules/identity/service";
import { paymentsService } from "@/modules/payments/service";

describe("fondasi US-001", () => {
  it("menyediakan copy halaman awal berbahasa Indonesia", () => {
    expect(APP_NAME).toBe("Platform Event Komunitas Indonesia");
    expect(HOME_HEADING.length).toBeGreaterThan(0);
    expect(HOME_INTRO).toMatch(/Indonesia/);
  });

  it("mengekspos service publik modul tanpa membuka repository ke modul lain", () => {
    expect(identityService.moduleName).toBe("identity");
    expect(paymentsService.moduleName).toBe("payments");
  });

  it("mengabaikan file .env di Git, kecuali .env.example", () => {
    const gitignore = readFileSync(".gitignore", "utf8");
    expect(gitignore).toMatch(/^\.env\*$/m);
    expect(gitignore).toMatch(/^!\.env\.example$/m);

    const example = readFileSync(".env.example", "utf8");
    expect(example).not.toMatch(/sk_live|AKIA|BEGIN PRIVATE KEY/i);
  });
});
