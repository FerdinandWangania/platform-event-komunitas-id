# Graph Report - platform-event-komunitas-id  (2026-12-30)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 786 nodes · 1615 edges · 64 communities (38 shown, 26 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 9 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ba38983e`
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
- Community 56
- Community 57

## God Nodes (most connected - your core abstractions)
1. `createLogger()` - 32 edges
2. `vitest` - 30 edges
3. `compilerOptions` - 17 edges
4. `scripts` - 17 edges
5. `renderEmail()` - 16 edges
6. `drizzle-orm` - 15 edges
7. `redactUnknown()` - 14 edges
8. `parseEnv()` - 14 edges
9. `Logger` - 13 edges
10. `runJobs()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `getJob()` --calls--> `getDb()`  [EXTRACTED]
  tests/integration/jobs-queue.test.ts → src/db/client.ts
- `ensureTestDatabase()` --calls--> `sanitizeMigrationError()`  [EXTRACTED]
  scripts/migrate.ts → src/lib/sanitize-migration-error.ts
- `main()` --calls--> `loadEnvFiles()`  [EXTRACTED]
  scripts/migrate.ts → src/lib/load-env-files.ts
- `main()` --calls--> `sanitizeMigrationError()`  [EXTRACTED]
  scripts/migrate.ts → src/lib/sanitize-migration-error.ts
- `assertDestructiveTestGuard()` --calls--> `isLocalDatabaseHost()`  [EXTRACTED]
  tests/helpers/postgres-admin.ts → src/lib/env.ts

## Import Cycles
- None detected.

## Communities (64 total, 26 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.07
Nodes (58): getDb(), Database, Transaction, withTransaction(), BackoffOptions, computeBackoffMs(), DEFAULT_BACKOFF_BASE_MS, DEFAULT_BACKOFF_MAX_MS (+50 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (67): avoidCuttingMarker(), decodePercentEncodedUrls(), dropTrailingFragment(), EMAIL_PARTS, endOfLine(), fieldParts(), findKeyStart(), FREE_TEXT_SECRET_PARTS (+59 more)

### Community 2 - "Community 2"
Cohesion: 0.07
Nodes (35): postgres@3.4.12, drizzle-orm, postgres, closeDb(), timestamptz(), timestamptzNotNull(), uuidPrimaryKey(), jobs (+27 more)

### Community 3 - "Community 3"
Cohesion: 0.09
Nodes (27): getSql(), hashEmailForLog(), hashValueForLog(), hmacSha256Hex(), normalizeEmail(), readSessionPepper(), sha256Hex(), loadEnv() (+19 more)

### Community 4 - "Community 4"
Cohesion: 0.10
Nodes (27): register(), APP_ENVS, assertMigrationDatabaseUrl(), booleanString, databasePassword(), EMAIL_PROVIDER_NAMES, emailFrom, envSchema (+19 more)

### Community 5 - "Community 5"
Cohesion: 0.12
Nodes (18): dynamic, GET(), runtime, resetEnvCache(), checkDatabaseHealth(), HEALTH_QUERY_TIMEOUT_MS, HealthBody, HealthCheckResult (+10 more)

### Community 6 - "Community 6"
Cohesion: 0.11
Nodes (24): devDependencies, prettier@^3, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, tsx@4.23.18, @types/node@^22, @types/react@^19, @types/react-dom@^19 (+16 more)

### Community 7 - "Community 7"
Cohesion: 0.10
Nodes (22): environment, healthcheck, image, ports, restart, volumes, POSTGRES_DB, POSTGRES_PASSWORD (+14 more)

### Community 8 - "Community 8"
Cohesion: 0.15
Nodes (13): nextConfig, vitest, DEFAULT_EMAIL_FROM, EnvValidationError, SECURITY_HEADERS, CANARY_TOKEN, REQUIRED_ENV_KEYS, validEnv() (+5 more)

### Community 9 - "Community 9"
Cohesion: 0.18
Nodes (17): next, checkCookieMutationOrigin(), forbiddenOriginResponse(), hasCookieHeader(), HeaderReader, headersFromRecord(), isWebhookPath(), MUTATING_METHODS (+9 more)

### Community 10 - "Community 10"
Cohesion: 0.17
Nodes (17): ensureTestDatabase(), main(), projectRoot, readValidatedTestDatabaseUrl(), createPostgresClient(), globalForDb, PostgresSslOptions, readPoolMax() (+9 more)

### Community 11 - "Community 11"
Cohesion: 0.15
Nodes (19): BuiltTemplate, escapeHtml(), escapeHtmlWithBreaks(), eventDetails(), oneLine(), parseSendEmailInput(), RenderedEmail, renderEmail() (+11 more)

### Community 12 - "Community 12"
Cohesion: 0.21
Nodes (12): react-dom@19.3.1, react-dom, dynamic, metadata, RootLayout(), Home(), DemoBanner(), APP_NAME (+4 more)

### Community 13 - "Community 13"
Cohesion: 0.10
Nodes (19): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+11 more)

### Community 14 - "Community 14"
Cohesion: 0.12
Nodes (17): scripts, build, check:repo, db:generate, db:migrate, db:migrate:test, dev, email:test (+9 more)

### Community 15 - "Community 15"
Cohesion: 0.16
Nodes (12): createResendEmailProvider(), fail(), readString(), ResendEmailProviderOptions, EMAIL_PROVIDERS, EMAIL_TEMPLATES, EmailProvider, EmailSendResult (+4 more)

### Community 16 - "Community 16"
Cohesion: 0.18
Nodes (13): example, forbidden, gitignore, tracked, childIsRunning(), cleanupAndExit(), ENV_FILES, main() (+5 more)

### Community 17 - "Community 17"
Cohesion: 0.13
Nodes (8): LEVEL_RANK, LOG_LEVELS, LogFields, Logger, logger, LogLevel, LogStream, readLogLevel()

### Community 18 - "Community 18"
Cohesion: 0.20
Nodes (14): env, APP_BASE_URL, APP_ENV, CREDENTIALS_ENCRYPTION_KEY, DATABASE_URL, DIRECT_DATABASE_URL, JOB_RUNNER_SECRET, MAILPIT_BASE_URL (+6 more)

### Community 19 - "Community 19"
Cohesion: 0.20
Nodes (8): classifySmtpError(), createSmtpEmailProvider(), fail(), SmtpEmailProviderOptions, SendEmailInput, MailpitDetail, MailpitSummary, input

### Community 20 - "Community 20"
Cohesion: 0.21
Nodes (5): createLogger(), write(), captureLogger(), captureLogger(), captureLogger()

### Community 21 - "Community 21"
Cohesion: 0.29
Nodes (9): "audit_logs", audit_logs_append_only(), audit_logs_community_created_idx, audit_logs_no_delete, audit_logs_no_truncate, audit_logs_no_update, "rate_limits", audit_logs_force_created_at() (+1 more)

### Community 22 - "Community 22"
Cohesion: 0.21
Nodes (11): escapeSelectorRegex(), eslintConfig, moduleBoundaryConfigs, modules, repositoryImportRegex(), restrictAllRepositories, restrictedRepositoryRules(), eslint-config-next@16.5.3 (+3 more)

### Community 23 - "Community 23"
Cohesion: 0.17
Nodes (11): concurrency, cancel-in-progress, group, jobs, name, on, pull_request, push (+3 more)

### Community 24 - "Community 24"
Cohesion: 0.29
Nodes (8): createSimulatedEmailProvider(), maskEmailRecipient(), maskLinksInHtml(), maskLinksInText(), SimulatedEmailProviderOptions, SimulatedEmailRecord, redactText(), input

### Community 25 - "Community 25"
Cohesion: 0.27
Nodes (8): createEmailProviderFromConfig(), createEmailProviderFromEnv(), CreateEmailProviderOptions, EmailProviderConfig, resolveEmailProviderConfig(), EmailProviderName, AppEnv, isLocalSmtpHost()

### Community 26 - "Community 26"
Cohesion: 0.22
Nodes (9): dependencies, drizzle-orm@0.45.4, next@16.5.3, nodemailer@11.4.1, react@19.3.1, zod@4.6.7, nodemailer, react (+1 more)

### Community 27 - "Community 27"
Cohesion: 0.31
Nodes (4): main(), projectRoot, readArgument(), loadEnvFiles()

### Community 28 - "Community 28"
Cohesion: 0.42
Nodes (7): passwordFormsFromUrl(), rawPasswordFromUrl(), readSqlState(), redactConnectionSecrets(), redactSecrets(), sanitizeMigrationError(), stripQueryParams()

### Community 29 - "Community 29"
Cohesion: 0.43
Nodes (7): "jobs", jobs_claim_idx, jobs_dedupe_key_uidx, jobs_running_lock_idx, "outbox_events", outbox_events_dedupe_key_uidx, outbox_events_pending_idx

### Community 30 - "Community 30"
Cohesion: 0.25
Nodes (8): name, runs-on, steps, timeout-minutes, ci, name, run, uses

### Community 31 - "Community 31"
Cohesion: 0.25
Nodes (8): POSTGRES_DB, POSTGRES_PASSWORD, POSTGRES_USER, env, image, options, ports, postgres

### Community 32 - "Community 32"
Cohesion: 0.25
Nodes (8): with, cache, fetch-depth, key, node-version-file, path, persist-credentials, restore-keys

### Community 33 - "Community 33"
Cohesion: 0.39
Nodes (8): collectPublicSecretNames(), collectVariableNames(), emptyToUndefined(), isPemCertificate(), normalizeCaCert(), normalizeEnvSource(), parseEnv(), resolveDatabaseCaCert()

### Community 34 - "Community 34"
Cohesion: 0.29
Nodes (6): interval, updates, directory, package-ecosystem, schedule, version

### Community 35 - "Community 35"
Cohesion: 0.29
Nodes (3): eslint@9.39.5, eslint, identityRepository

### Community 36 - "Community 36"
Cohesion: 0.40
Nodes (5): services, image, options, ports, mailpit

### Community 37 - "Community 37"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

## Knowledge Gaps
- **26 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `Community 8` to `Community 0`, `Community 2`, `Community 3`, `Community 5`, `Community 6`, `Community 9`, `Community 11`, `Community 12`, `Community 15`, `Community 19`, `Community 24`, `Community 28`, `Community 35`?**
  _High betweenness centrality (0.133) - this node is a cross-community bridge._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.07313738892686261 - nodes in this community are weakly interconnected._
- **Why does `createLogger()` connect `Community 20` to `Community 0`, `Community 3`, `Community 5`, `Community 15`, `Community 17`, `Community 19`, `Community 24`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.05712050078247261 - nodes in this community are weakly interconnected._
- **Why does `drizzle-orm` connect `Community 2` to `Community 0`, `Community 1`, `Community 6`, `Community 10`, `Community 26`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.07474747474747474 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.09230769230769231 - nodes in this community are weakly interconnected._