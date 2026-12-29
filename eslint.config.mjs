import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier";

const modules = [
  "identity",
  "community",
  "events",
  "registration",
  "pricing",
  "payments",
  "tickets",
  "communication",
  "analytics",
  "audit",
  "demo",
];

function repositoryImportPatterns(moduleNames) {
  return moduleNames.flatMap((moduleName) => [
    `@/modules/${moduleName}/repository`,
    `@/modules/${moduleName}/repository.ts`,
    `**/modules/${moduleName}/repository`,
    `**/modules/${moduleName}/repository.ts`,
    `../${moduleName}/repository`,
    `../${moduleName}/repository.ts`,
  ]);
}

const restrictAllRepositories = {
  files: [
    "src/app/**/*.{ts,tsx}",
    "src/lib/**/*.{ts,tsx}",
    "src/jobs/**/*.{ts,tsx}",
    "src/adapters/**/*.{ts,tsx}",
    "src/db/**/*.{ts,tsx}",
    "src/components/**/*.{ts,tsx}",
    "tests/**/*.{ts,tsx}",
  ],
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            group: repositoryImportPatterns(modules),
            message:
              "Jangan impor repository modul. Dari luar modul, pakai service.ts.",
          },
        ],
      },
    ],
  },
};

const moduleBoundaryConfigs = modules.map((moduleName) => ({
  files: [`src/modules/${moduleName}/**/*.{ts,tsx}`],
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            group: repositoryImportPatterns(
              modules.filter((name) => name !== moduleName),
            ),
            message:
              "Modul lain hanya boleh diimpor lewat service.ts, bukan repository.ts.",
          },
        ],
      },
    ],
  },
}));

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  restrictAllRepositories,
  ...moduleBoundaryConfigs,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "next-env.d.ts",
    "docs/**",
  ]),
]);

export default eslintConfig;
