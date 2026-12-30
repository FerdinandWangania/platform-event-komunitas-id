# Graph Report - platform-event-komunitas-id  (2026-12-30)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 705 nodes · 1351 edges · 64 communities (36 shown, 28 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 9 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `8662964a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 12
- Community 13
- Community 14
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19
- Community 20
- Community 21
- Community 22
- Community 23
- Community 24
- Community 25
- Community 26
- Community 27
- Community 28
- Community 29
- Community 30
- Community 31
- Community 32
- Community 33
- Community 34
- Community 35
- Community 36
- Community 37
- Community 38
- Community 39
- Community 40
- Community 41
- Community 42
- Community 43
- Community 44
- Community 45
- Community 46
- Community 47
- Community 48
- Community 49
- Community 50
- Community 51
- Community 52
- Community 53
- Community 54
- Community 55

## God Nodes (most connected - your core abstractions)
1. `createLogger()` - 27 edges
2. `vitest` - 27 edges
3. `compilerOptions` - 17 edges
4. `scripts` - 17 edges
5. `renderEmail()` - 16 edges
6. `redactUnknown()` - 14 edges
7. `parseEnv()` - 14 edges
8. `env` - 13 edges
9. `redactSensitiveText()` - 12 edges
10. `createPostgresClient()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `memoryLogger()` --calls--> `createLogger()`  [EXTRACTED]
  tests/unit/logger.test.ts → src/lib/logger.ts
- `ensureTestDatabase()` --calls--> `createPostgresClient()`  [EXTRACTED]
  scripts/migrate.ts → src/db/client.ts
- `main()` --calls--> `createPostgresClient()`  [EXTRACTED]
  scripts/migrate.ts → src/db/client.ts
- `main()` --calls--> `parseEnv()`  [EXTRACTED]
  scripts/send-test-email.ts → src/lib/env.ts
- `main()` --calls--> `loadEnvFiles()`  [EXTRACTED]
  scripts/migrate.ts → src/lib/load-env-files.ts

## Import Cycles
- None detected.

## Communities (64 total, 28 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.07
Nodes (57): hashEmailForLog(), hashValueForLog(), hmacSha256Hex(), normalizeEmail(), readSessionPepper(), sha256Hex(), buildKeyTuple(), hashRateLimitKey() (+49 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (37): drizzle-orm, closeDb(), getDb(), timestamptzNotNull(), uuidPrimaryKey(), rateLimits, Database, Transaction (+29 more)

### Community 2 - "Community 2"
Cohesion: 0.08
Nodes (35): next, getSql(), loadEnv(), checkCookieMutationOrigin(), forbiddenOriginResponse(), hasCookieHeader(), HeaderReader, headersFromRecord() (+27 more)

### Community 3 - "Community 3"
Cohesion: 0.09
Nodes (27): nextConfig, vitest, DEFAULT_EMAIL_FROM, dynamic, GET(), runtime, EnvValidationError, resetEnvCache() (+19 more)

### Community 4 - "Community 4"
Cohesion: 0.09
Nodes (28): register(), APP_ENVS, AppEnv, assertMigrationDatabaseUrl(), booleanString, databasePassword(), EMAIL_PROVIDER_NAMES, emailFrom (+20 more)

### Community 5 - "Community 5"
Cohesion: 0.16
Nodes (19): postgres@3.4.12, postgres, adminUrl(), assertDestructiveTestGuard(), assertSafeTestDatabaseName(), assertTestDatabaseUrl(), createEmptyTestDatabase(), databaseNameFromUrl() (+11 more)

### Community 6 - "Community 6"
Cohesion: 0.10
Nodes (22): environment, healthcheck, image, ports, restart, volumes, POSTGRES_DB, POSTGRES_PASSWORD (+14 more)

### Community 7 - "Community 7"
Cohesion: 0.14
Nodes (19): BuiltTemplate, escapeHtml(), escapeHtmlWithBreaks(), eventDetails(), oneLine(), parseSendEmailInput(), RenderedEmail, renderEmail() (+11 more)

### Community 8 - "Community 8"
Cohesion: 0.21
Nodes (12): react-dom@19.3.1, react-dom, dynamic, metadata, RootLayout(), Home(), DemoBanner(), APP_NAME (+4 more)

### Community 9 - "Community 9"
Cohesion: 0.13
Nodes (11): classifySmtpError(), createSmtpEmailProvider(), fail(), SmtpEmailProviderOptions, CapturedSmtpMessage, extractAddress(), FakeSmtpServer, startFakeSmtpServer() (+3 more)

### Community 10 - "Community 10"
Cohesion: 0.10
Nodes (19): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+11 more)

### Community 11 - "Community 11"
Cohesion: 0.19
Nodes (11): createEmailProviderFromConfig(), CreateEmailProviderOptions, EmailProviderConfig, createSimulatedEmailProvider(), maskEmailRecipient(), maskLinksInHtml(), maskLinksInText(), SimulatedEmailProviderOptions (+3 more)

### Community 12 - "Community 12"
Cohesion: 0.18
Nodes (13): createResendEmailProvider(), fail(), readString(), ResendEmailProviderOptions, EMAIL_PROVIDERS, EmailProviderName, EmailSendResult, EmailValidationError (+5 more)

### Community 13 - "Community 13"
Cohesion: 0.12
Nodes (17): scripts, build, check:repo, db:generate, db:migrate, db:migrate:test, dev, email:test (+9 more)

### Community 14 - "Community 14"
Cohesion: 0.18
Nodes (13): example, forbidden, gitignore, tracked, childIsRunning(), cleanupAndExit(), ENV_FILES, main() (+5 more)

### Community 15 - "Community 15"
Cohesion: 0.13
Nodes (8): LEVEL_RANK, LOG_LEVELS, LogFields, Logger, logger, LogLevel, LogStream, readLogLevel()

### Community 16 - "Community 16"
Cohesion: 0.20
Nodes (14): env, APP_BASE_URL, APP_ENV, CREDENTIALS_ENCRYPTION_KEY, DATABASE_URL, DIRECT_DATABASE_URL, JOB_RUNNER_SECRET, MAILPIT_BASE_URL (+6 more)

### Community 17 - "Community 17"
Cohesion: 0.14
Nodes (14): devDependencies, drizzle-kit@0.31.11, prettier@^3, @tailwindcss/turbopack@4.3.3, @types/node@^22, @types/react@^19, typescript@^5, vitest@^5 (+6 more)

### Community 18 - "Community 18"
Cohesion: 0.21
Nodes (11): createPostgresClient(), globalForDb, PostgresSslOptions, readPoolMax(), SqlClient, SqlOptions, sslOptions(), isPemCertificate() (+3 more)

### Community 19 - "Community 19"
Cohesion: 0.21
Nodes (5): createLogger(), write(), captureLogger(), captureLogger(), captureLogger()

### Community 20 - "Community 20"
Cohesion: 0.29
Nodes (9): "audit_logs", audit_logs_append_only(), audit_logs_community_created_idx, audit_logs_no_delete, audit_logs_no_truncate, audit_logs_no_update, "rate_limits", audit_logs_force_created_at() (+1 more)

### Community 21 - "Community 21"
Cohesion: 0.24
Nodes (7): main(), projectRoot, readArgument(), createEmailProviderFromEnv(), resolveEmailProviderConfig(), isLocalSmtpHost(), loadEnvFiles()

### Community 22 - "Community 22"
Cohesion: 0.21
Nodes (11): escapeSelectorRegex(), eslintConfig, moduleBoundaryConfigs, modules, repositoryImportRegex(), restrictAllRepositories, restrictedRepositoryRules(), eslint-config-next@16.5.3 (+3 more)

### Community 23 - "Community 23"
Cohesion: 0.17
Nodes (11): concurrency, cancel-in-progress, group, jobs, name, on, pull_request, push (+3 more)

### Community 24 - "Community 24"
Cohesion: 0.18
Nodes (10): tailwindcss@4.3.3, tsx@4.23.18, engines, node, name, packageManager, private, version (+2 more)

### Community 25 - "Community 25"
Cohesion: 0.33
Nodes (9): ensureTestDatabase(), main(), passwordFormsFromUrl(), rawPasswordFromUrl(), readSqlState(), redactConnectionSecrets(), redactSecrets(), sanitizeMigrationError() (+1 more)

### Community 26 - "Community 26"
Cohesion: 0.36
Nodes (7): projectRoot, readValidatedTestDatabaseUrl(), formatEnvError(), getMigrationDatabaseUrl(), isLocalDatabaseHost(), assertMigrationsAllowedInThisProcess(), emptyToUndefined()

### Community 27 - "Community 27"
Cohesion: 0.22
Nodes (9): dependencies, drizzle-orm@0.45.4, next@16.5.3, nodemailer@11.4.1, react@19.3.1, zod@4.6.7, nodemailer, react (+1 more)

### Community 28 - "Community 28"
Cohesion: 0.25
Nodes (8): name, runs-on, steps, timeout-minutes, ci, name, run, uses

### Community 29 - "Community 29"
Cohesion: 0.25
Nodes (8): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, env, image, options, ports, postgres

### Community 30 - "Community 30"
Cohesion: 0.25
Nodes (8): with, cache, fetch-depth, key, node-version-file, path, persist-credentials, restore-keys

### Community 31 - "Community 31"
Cohesion: 0.29
Nodes (6): interval, updates, directory, package-ecosystem, schedule, version

### Community 32 - "Community 32"
Cohesion: 0.29
Nodes (3): eslint@9.39.5, eslint, identityRepository

### Community 33 - "Community 33"
Cohesion: 0.40
Nodes (5): services, image, options, ports, mailpit

### Community 34 - "Community 34"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

### Community 35 - "Community 35"
Cohesion: 0.60
Nodes (5): collectPublicSecretNames(), collectVariableNames(), emptyToUndefined(), normalizeEnvSource(), parseEnv()

## Knowledge Gaps
- **28 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `Community 3` to `Community 0`, `Community 1`, `Community 2`, `Community 5`, `Community 8`, `Community 9`, `Community 11`, `Community 12`, `Community 17`, `Community 24`, `Community 25`, `Community 32`?**
  _High betweenness centrality (0.136) - this node is a cross-community bridge._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.06758832565284179 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `Community 27` to `Community 1`, `Community 4`, `Community 7`, `Community 24`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.06623376623376623 - nodes in this community are weakly interconnected._
- **Why does `scripts` connect `Community 13` to `Community 24`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.07624113475177305 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.08562367864693446 - nodes in this community are weakly interconnected._