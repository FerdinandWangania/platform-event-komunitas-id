# Graph Report - platform-event-komunitas-id  (2026-12-30)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 593 nodes · 1087 edges · 46 communities (19 shown, 27 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ba62eab0`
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

## God Nodes (most connected - your core abstractions)
1. `vitest` - 21 edges
2. `compilerOptions` - 17 edges
3. `scripts` - 16 edges
4. `createLogger()` - 14 edges
5. `redactUnknown()` - 14 edges
6. `createPostgresClient()` - 12 edges
7. `redactSensitiveText()` - 12 edges
8. `loadEnv()` - 11 edges
9. `isLocalDatabaseHost()` - 11 edges
10. `drizzle-orm` - 11 edges

## Surprising Connections (you probably didn't know these)
- `ensureTestDatabase()` --calls--> `sanitizeMigrationError()`  [EXTRACTED]
  scripts/migrate.ts → src/lib/sanitize-migration-error.ts
- `main()` --calls--> `loadEnvFiles()`  [EXTRACTED]
  scripts/migrate.ts → src/lib/load-env-files.ts
- `main()` --calls--> `sanitizeMigrationError()`  [EXTRACTED]
  scripts/migrate.ts → src/lib/sanitize-migration-error.ts
- `assertDestructiveTestGuard()` --calls--> `isLocalDatabaseHost()`  [EXTRACTED]
  tests/helpers/postgres-admin.ts → src/lib/env.ts
- `memoryLogger()` --calls--> `createLogger()`  [EXTRACTED]
  tests/unit/logger.test.ts → src/lib/logger.ts

## Import Cycles
- None detected.

## Communities (46 total, 27 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (37): getSql(), hashEmailForLog(), hashValueForLog(), hmacSha256Hex(), normalizeEmail(), readSessionPepper(), sha256Hex(), loadEnv() (+29 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (49): ensureTestDatabase(), main(), projectRoot, readValidatedTestDatabaseUrl(), createPostgresClient(), globalForDb, PostgresSslOptions, readPoolMax() (+41 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (45): escapeSelectorRegex(), eslintConfig, moduleBoundaryConfigs, modules, repositoryImportRegex(), restrictAllRepositories, restrictedRepositoryRules(), dependencies (+37 more)

### Community 3 - "Community 3"
Cohesion: 0.09
Nodes (48): avoidCuttingMarker(), decodePercentEncodedUrls(), dropTrailingFragment(), EMAIL_PARTS, endOfLine(), fieldParts(), findKeyStart(), FREE_TEXT_SECRET_PARTS (+40 more)

### Community 4 - "Community 4"
Cohesion: 0.05
Nodes (47): env, name, runs-on, services, steps, timeout-minutes, concurrency, cancel-in-progress (+39 more)

### Community 5 - "Community 5"
Cohesion: 0.09
Nodes (25): nextConfig, drizzle-kit@0.31.11, drizzle-kit, vitest, dynamic, GET(), runtime, resetEnvCache() (+17 more)

### Community 6 - "Community 6"
Cohesion: 0.10
Nodes (26): closeDb(), getDb(), Database, Transaction, withTransaction(), redactValue(), textContainsSensitiveData(), AuditExecutor (+18 more)

### Community 7 - "Community 7"
Cohesion: 0.16
Nodes (19): postgres@3.4.12, postgres, adminUrl(), assertDestructiveTestGuard(), assertSafeTestDatabaseName(), assertTestDatabaseUrl(), createEmptyTestDatabase(), databaseNameFromUrl() (+11 more)

### Community 8 - "Community 8"
Cohesion: 0.10
Nodes (22): environment, healthcheck, image, ports, restart, volumes, POSTGRES_DB, POSTGRES_PASSWORD (+14 more)

### Community 9 - "Community 9"
Cohesion: 0.15
Nodes (11): drizzle-orm, timestamptzNotNull(), uuidPrimaryKey(), rateLimits, auditLogs, isSslRequest(), pgErrorResponse(), startCredentialEchoServer() (+3 more)

### Community 10 - "Community 10"
Cohesion: 0.18
Nodes (17): next, checkCookieMutationOrigin(), forbiddenOriginResponse(), hasCookieHeader(), HeaderReader, headersFromRecord(), isWebhookPath(), MUTATING_METHODS (+9 more)

### Community 11 - "Community 11"
Cohesion: 0.21
Nodes (12): react-dom@19.3.1, react-dom, dynamic, metadata, RootLayout(), Home(), DemoBanner(), APP_NAME (+4 more)

### Community 12 - "Community 12"
Cohesion: 0.10
Nodes (19): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+11 more)

### Community 13 - "Community 13"
Cohesion: 0.12
Nodes (16): scripts, build, check:repo, db:generate, db:migrate, db:migrate:test, dev, format (+8 more)

### Community 14 - "Community 14"
Cohesion: 0.18
Nodes (13): example, forbidden, gitignore, tracked, childIsRunning(), cleanupAndExit(), ENV_FILES, main() (+5 more)

### Community 15 - "Community 15"
Cohesion: 0.29
Nodes (9): "audit_logs", audit_logs_append_only(), audit_logs_community_created_idx, audit_logs_no_delete, audit_logs_no_truncate, audit_logs_no_update, "rate_limits", audit_logs_force_created_at() (+1 more)

### Community 16 - "Community 16"
Cohesion: 0.42
Nodes (7): passwordFormsFromUrl(), rawPasswordFromUrl(), readSqlState(), redactConnectionSecrets(), redactSecrets(), sanitizeMigrationError(), stripQueryParams()

### Community 17 - "Community 17"
Cohesion: 0.29
Nodes (6): interval, updates, directory, package-ecosystem, schedule, version

### Community 18 - "Community 18"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

## Knowledge Gaps
- **27 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `Community 5` to `Community 0`, `Community 2`, `Community 6`, `Community 7`, `Community 9`, `Community 10`, `Community 11`, `Community 16`?**
  _High betweenness centrality (0.117) - this node is a cross-community bridge._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.05658381808566896 - nodes in this community are weakly interconnected._
- **Why does `scripts` connect `Community 13` to `Community 2`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.07130333138515488 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `Community 2` to `Community 1`, `Community 6`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.05333333333333334 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.08673469387755102 - nodes in this community are weakly interconnected._