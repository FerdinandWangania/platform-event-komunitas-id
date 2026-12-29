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

function repositoryImportRegex(moduleNames) {
  return `(^|/)(${moduleNames.join("|")})/repository(\\.ts)?$`;
}

function escapeSelectorRegex(regex) {
  return regex.replaceAll("/", "\\/");
}

function restrictedRepositoryRules(moduleNames, message) {
  const regex = repositoryImportRegex(moduleNames);
  return {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            regex,
            message,
          },
        ],
      },
    ],
    "no-restricted-syntax": [
      "error",
      {
        selector: `ImportExpression[source.value=/${escapeSelectorRegex(regex)}/]`,
        message,
      },
    ],
  };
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
  rules: restrictedRepositoryRules(
    modules,
    "Jangan impor repository modul. Dari luar modul, pakai service.ts.",
  ),
};

const moduleBoundaryConfigs = modules.map((moduleName) => ({
  files: [`src/modules/${moduleName}/**/*.{ts,tsx}`],
  rules: restrictedRepositoryRules(
    modules.filter((name) => name !== moduleName),
    "Modul lain hanya boleh diimpor lewat service.ts, bukan repository.ts.",
  ),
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
    "graphify-out/**",
  ]),
]);

export default eslintConfig;
