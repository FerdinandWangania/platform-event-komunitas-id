# Graph Report - platform-event-komunitas-id  (2026-12-29)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 190 nodes · 188 edges · 42 communities (10 shown, 32 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9e6fbc73`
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

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 17 edges
2. `scripts` - 10 edges
3. `with` - 8 edges
4. `vitest` - 6 edges
5. `ci` - 5 edges
6. `steps` - 5 edges
7. `APP_NAME` - 5 edges
8. `restrictedRepositoryRules()` - 4 edges
9. `eslint` - 4 edges
10. `next` - 4 edges

## Surprising Connections (you probably didn't know these)
- `vitest@^5` --declares--> `vitest`  [EXTRACTED]
  package.json → package.json  _Bridges community 0 → community 6_

## Import Cycles
- None detected.

## Communities (42 total, 32 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.10
Nodes (26): devDependencies, eslint-config-next@16.5.3, eslint-config-prettier@^10, prettier@^3, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, @types/node@^22, @types/react@^19 (+18 more)

### Community 1 - "Community 1"
Cohesion: 0.10
Nodes (19): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+11 more)

### Community 2 - "Community 2"
Cohesion: 0.12
Nodes (15): name, runs-on, timeout-minutes, concurrency, cancel-in-progress, group, jobs, ci (+7 more)

### Community 3 - "Community 3"
Cohesion: 0.16
Nodes (10): escapeSelectorRegex(), eslintConfig, moduleBoundaryConfigs, modules, repositoryImportRegex(), restrictAllRepositories, restrictedRepositoryRules(), eslint@9.39.5 (+2 more)

### Community 4 - "Community 4"
Cohesion: 0.15
Nodes (9): nextConfig, dependencies, next@16.5.3, react@19.3.1, react-dom@19.3.1, next, react, react-dom (+1 more)

### Community 5 - "Community 5"
Cohesion: 0.17
Nodes (12): steps, name, run, uses, with, cache, fetch-depth, key (+4 more)

### Community 6 - "Community 6"
Cohesion: 0.35
Nodes (5): vitest, Home(), APP_NAME, HOME_HEADING, HOME_INTRO

### Community 7 - "Community 7"
Cohesion: 0.20
Nodes (10): scripts, build, dev, format, lint, lint:fix, start, test (+2 more)

### Community 8 - "Community 8"
Cohesion: 0.29
Nodes (6): interval, updates, directory, package-ecosystem, schedule, version

### Community 9 - "Community 9"
Cohesion: 0.40
Nodes (4): printWidth, semi, singleQuote, trailingComma

## Knowledge Gaps
- **32 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `Community 6` to `Community 0`, `Community 3`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.09971509971509972 - nodes in this community are weakly interconnected._
- **Why does `scripts` connect `Community 7` to `Community 0`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Why does `devDependencies` connect `Community 0` to `Community 3`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._