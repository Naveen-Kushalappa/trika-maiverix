# Code Quality Assessment — trika-maiverix (Daily Face)

## Test Coverage

| Metric | Value |
|---|---|
| Test framework | Node.js built-in `node:test` + `node:assert/strict` |
| Test files | 5 (`cameraCapture` 6 tests, `consent` 10, `ingredientMap` 22, `qualityMessages`, `resizeImage` 5), flat in `__tests__/` |
| Coverage tooling | None configured; coverage % unknown |

**Tested**: pure `lib/` logic — ingredient map and look-for/avoid tables (requirement-cited tests, incl. a check that catalogue names resolve), consent rules, quality/face-check message maps, `calcScale` boundaries, camera-capture helper.

**Not tested**:
- `lib/faceCheck.ts` (needs browser globals)
- All pages (`app/upload/page.tsx`, `app/report/page.tsx`, guide, landing) and `app/api/analyze/route.ts`
- No DOM or React test tooling (no jsdom, no Testing Library); no integration tests. A consent feature is automatically testable only as a pure `lib/` module (e.g. a consent-state helper); checkbox gating and redirects are manual unless tooling is added, which conflicts with "zero new dependencies" (SPEC §15).

## Linting and Types

- ESLint 10 flat config (`eslint.config.mjs`, Next core-web-vitals + typescript, ignores `.next/`, `out/`, `build/`, `.claude/**`, `aidlc/**`); `npm run lint`; no CI enforcement. No Prettier yet (team plans it).
- Inline disables: `react-hooks/set-state-in-effect`, `@next/next/no-img-element` (preview `<img>` with object URL).
- TypeScript strict, `noEmit`, `isolatedModules`, `allowImportingTsExtensions`, `@/*` alias.

## Documentation Quality

- `README.md`: good (run steps, structure table, AI-DLC workflow) but "Where things live" is stale (lists 3 `lib/` helpers, omits `cameraCapture`).
- `SPEC.md`: thorough; ends with a duplicated §15 table and §16 (PLAN task T-I covers the cleanup).
- `PLAN.md`, `tasks.csv`: detailed task IDs and dependencies. `lib/` has partial doc comments.

## CI/CD

None (no `.github/`, no pipeline files, no Dockerfile). Manual check per README: `npm test && npm run lint && npm run build`. Deployment (E1) not started.

## Catalogue and Matching Data Quality

- `scripts/validateCatalogue.ts` checks fields, vocabularies, tier-vs-price, duplicate ids and step presence; it does not check tiers are all present (despite its message) and does not check ingredient names against `INGREDIENT_IDS`.
- Ingredient lists are illustrative and snake_case; 18 distinct names are not canonical IDs, so matching must go through `toIngredientId`.
- No product lists `fragrance` in `all_ingredients`; the fragrance avoid rule cannot fire from names (only `fragrance_free` carries the signal).
- Premium tier has one product per step. The concern and avoid tables are unreviewed (`INGREDIENT_MAP_REVIEWED = false`).

## Technical Debt

| Debt Item | Severity | Location | Planned fix |
|---|---|---|---|
| No consent gate in the pages (US-1); `lib/consent.ts` helpers exist | High | (absent); `app/upload/guide/page.tsx`, `app/upload/page.tsx` | Task C1 (this intent) |
| Camera `getUserMedia` and file capture precede any consent | High | `app/upload/page.tsx:55,97` | Task C1 |
| Report "Start over"/"Analyse another photo" links bypass consent | Medium | `app/report/page.tsx` | Task C1 |
| Pages directly reachable by URL, no gating | Medium | `/upload`, `/upload/guide` | Task C1 |
| Guide-page privacy sentence overlaps/contradicts future consent copy | Medium | `app/upload/guide/page.tsx:42-44` | Decide in C1 |
| `df_analysis` written before `usable` check | Low | `app/upload/page.tsx:134-135` | None |
| /api/analyze is a stub, unauthenticated, consent-unaware | High | `app/api/analyze/route.ts` | Tasks A2-A4 |
| Landing page is boilerplate; layout metadata "Create Next App" | Medium | `app/page.tsx`, `app/layout.tsx` | Task C2 / unowned |
| /api/recommend not implemented | High | (absent) | Tasks B3, B4 |
| No zod contract validation | Medium | upload page, API route | Task A1 |
| MediaPipe from CDN, unpinned `@latest`, no fallback | Medium | `lib/faceCheck.ts` | None |
| No coverage instrumentation; no CI | Low | `package.json` | E1 (deploy only) |
| Singleton MediaPipe detector in module scope | Low | `lib/faceCheck.ts` | Accepted (ponytail) |
| README structure table stale | Low | `README.md` | None |
| Ingredient map and concern tables unreviewed by BA/HR/PM | Medium | `lib/ingredientMap.ts` | Owner review before shipping |
| `scripts/run-tests.mjs` unused; `npm test` relies on an old Node flag | Low | `package.json` | None |
| No loader or shared types for catalogue data, severity or analysis | Medium | `lib/` (no `contract.ts`) | A1, B3 |
