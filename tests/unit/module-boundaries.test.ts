import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

async function lintSnippet(code: string, filePath: string) {
  const eslint = new ESLint({ cwd: process.cwd() });
  const [result] = await eslint.lintText(code, { filePath });
  return result;
}

function boundaryMessages(result: Awaited<ReturnType<typeof lintSnippet>>) {
  return (
    result?.messages.filter((message) =>
      ["no-restricted-imports", "no-restricted-syntax"].includes(
        message.ruleId ?? "",
      ),
    ) ?? []
  );
}

describe("batas modul", { timeout: 15_000 }, () => {
  it("membuat lint gagal jika satu modul mengimpor repository modul lain", async () => {
    const result = await lintSnippet(
      'import { identityRepository } from "@/modules/identity/repository";\nvoid identityRepository;\n',
      "src/modules/payments/service.ts",
    );

    expect(result?.errorCount).toBeGreaterThan(0);
    expect(
      boundaryMessages(result).some(
        (message) => message.ruleId === "no-restricted-imports",
      ),
    ).toBe(true);
  });

  it("membuat lint gagal jika subfolder modul mengimpor repository modul lain lewat path relatif", async () => {
    const result = await lintSnippet(
      'import { identityRepository } from "../../identity/repository";\nvoid identityRepository;\n',
      "src/modules/payments/internal/x.ts",
    );

    expect(result?.errorCount).toBeGreaterThan(0);
    expect(
      boundaryMessages(result).some(
        (message) => message.ruleId === "no-restricted-imports",
      ),
    ).toBe(true);
  });

  it("membuat lint gagal jika satu modul memakai dynamic import ke repository modul lain", async () => {
    const result = await lintSnippet(
      'const loaded = await import("@/modules/identity/repository");\nvoid loaded;\n',
      "src/modules/payments/service.ts",
    );

    expect(result?.errorCount).toBeGreaterThan(0);
    expect(
      boundaryMessages(result).some(
        (message) => message.ruleId === "no-restricted-syntax",
      ),
    ).toBe(true);
  });

  it("mengizinkan modul mengimpor repository miliknya sendiri", async () => {
    const result = await lintSnippet(
      'import { identityRepository } from "./repository";\nvoid identityRepository;\n',
      "src/modules/identity/service.ts",
    );

    expect(boundaryMessages(result)).toEqual([]);
  });
});
