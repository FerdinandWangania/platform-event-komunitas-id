import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ESLint } from "eslint";
import { afterEach, describe, expect, it } from "vitest";

const fixtureDir = path.join(
  process.cwd(),
  "src/modules/payments/__lint_fixture__",
);
const fixtureFile = path.join(fixtureDir, "forbidden-repository-import.ts");

describe("batas modul", () => {
  afterEach(() => {
    rmSync(fixtureDir, { recursive: true, force: true });
  });

  it("membuat lint gagal jika satu modul mengimpor repository modul lain", async () => {
    mkdirSync(fixtureDir, { recursive: true });
    writeFileSync(
      fixtureFile,
      'import { identityRepository } from "@/modules/identity/repository";\nvoid identityRepository;\n',
    );

    const eslint = new ESLint({ cwd: process.cwd() });
    const [result] = await eslint.lintFiles([fixtureFile]);

    expect(result?.errorCount).toBeGreaterThan(0);
    expect(
      result?.messages.some(
        (message) => message.ruleId === "no-restricted-imports",
      ),
    ).toBe(true);
  });

  it("mengizinkan modul mengimpor repository miliknya sendiri", async () => {
    const eslint = new ESLint({ cwd: process.cwd() });
    const [result] = await eslint.lintText(
      'import { identityRepository } from "./repository";\nvoid identityRepository;\n',
      { filePath: "src/modules/identity/service.ts" },
    );

    const restricted = result?.messages.filter(
      (message) => message.ruleId === "no-restricted-imports",
    );
    expect(restricted).toEqual([]);
  });
});
