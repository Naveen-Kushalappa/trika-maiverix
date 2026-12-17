# Code Quality Assessment — trika-maiverix (Daily Face)

## Test Coverage

| Metric | Value |
|---|---|
| Test framework | Node.js built-in `node:test` + `node:assert/strict` |
| Test files | 21 in flat `__tests__/` at commit a80ea8f: 20 `*.test.ts` plus the `recommendFakes.ts` helper (the earlier count of 13 predates B4) |
| Test command | `npm test` = `node --experimental-transform-types --test '__tests__/**/*.test.ts'`; `scripts/run-tests.mjs` is an unwired alternative runner |
| Coverage tooling | None configured; coverage % unknown |

Files by area: llm and service (`llmProviders`, `llmConfigBudgetCache`, `readLimited`, `recommendInput`, `recommendWhy`, `recommendService`, `recommendClient`, `recommendSecurity`), matching and view (`recommend`, `recommendations`, `recommendationsPage`, `ingredientMap`, `explanationGuard`), browser helpers (`cameraCapture`, `consent`, `qualityMessages`, `resizeImage`), page and layout text (`layout`, `site`, `pages`). Top-level `test(` counts from the earlier scan (unchanged files): ingredientMap 22, recommend 15, site 15, layout 11, consent 10, pages 8, recommendations 8, cameraCapture 6, explanationGuard 6, resizeImage 5, qualityMessages 0 (looped only). Newer files: recommendService about 30, llmProviders 13, readLimited 9, recommendSecurity 9 (counted by `grep '^test('`).

**Tested**: pure `lib/` logic — ingredient map, selection rules, recommendations view logic (including `productImageSrc`), explanation guard, consent rules, quality/face-check message maps, `calcScale` boundaries, camera-capture helper, shared layout classes, site links and page text, the whole recommend service with fakes (providers, clock, timer, log), both LLM adapters against a fake `fetch`, config/budget/cache, `readLimited`, input cleaning, the browser client wrapper, and static security rules (server-only keys, client-reach, no `NEXT_PUBLIC_` secrets, `.env.example` names).

**Not tested**:
- `app/api/analyze/route.ts` and `app/api/recommend/route.ts` (routes are thin; the recommend logic is tested through the service)
- `app/upload/page.tsx` and `app/report/page.tsx` behaviour (only `layout.test.ts` reads their source for layout classes)
- `lib/faceCheck.ts` (needs browser globals)
- `app/_components/ProductImage.tsx` — the component with the failing image display; no DOM test tooling exists
- `app/recommendations/page.tsx` — only `recommendationsPage.test.ts` reads source for banned classes
- No DOM or React test tooling (no jsdom, no Testing Library); no integration tests. Adding it conflicts with "zero new dependencies" (SPEC §15).

### About Us text checks (verified at b1238a8)

`__tests__/pages.test.ts` is the only test that reads the About text:
- `:33` the title, intro, headings and body together must include the exact string `DailyFace by Trika Technologies`. The sentence "DailyFace is developed by Trika Technologies." does not contain it and fails this check.
- `:34` `COPYRIGHT_OWNER` must equal that same string.
- `:35-36` no `@` and no three digits in a row.
- `:16-21`, `:57-64` About has a title, at least one section, a `| DailyFace` browser title and uses `ContentPage`.

`site.test.ts` pins the About and Privacy link labels, order and routes, not the text. The test file count is now 30 (21 at a80ea8f); the nine new files were not read in full.

**Note on `productImageSrc` test coverage**: `__tests__/recommendations.test.ts` tests the `productImageSrc` function. It likely asserts that absolute `https://` URLs return `null` (the current in-app-path guard). When the fix is applied to accept `https://` URLs, this test must be updated or it will fail. This is the expected failure for TDD — the test should be updated to assert the new correct behaviour before the fix is applied.

### Test patterns an analyze change must fit

| File | What it pins |
|---|---|
| `llmProviders.test.ts` | The exact request body and headers of both adapters (including `temperature` 0.2, Gemini `thinkingConfig`, Groq `reasoning_effort`), failure mapping to the six kinds, no key or request text in a result |
| `recommendSecurity.test.ts` | Static lists `NEW_MODULES` (relative imports and `node:crypto` only, no default exports, no `process.env` or key names outside `lib/llm/config.ts`, no forwarding-header names) and `isServerOnly` (client components and `lib/recommendClient.ts` may not reach `lib/llm/`, `app/api/`, or the listed lib files); a graph-walker sanity check; no `NEXT_PUBLIC_*KEY|SECRET|TOKEN` in `app/`, `lib/`, `.env.example`; `.env.example` holds seven names with empty values |
| `recommendService.test.ts` | The service pattern a new analyze service can copy: injected providers, clock, timer and log; deadline and per-provider limit cases; "no key, IP or analysis text reaches a response or a log line"; closed log-line fields |
| `readLimited.test.ts` | 32768-byte limit, byte (not character) counting, ignored `Content-Length`, abort handling, multi-byte characters split across chunks |
| `qualityMessages.test.ts` | Each of the five §8 reasons and two face errors maps to a non-empty string |
| `pages.test.ts`, `site.test.ts`, `layout.test.ts` | Source-text checks with `readFileSync` and `assert.match`; layout test lists `app/upload/page.tsx` and `app/report/page.tsx` |
| `recommendations.test.ts` | Likely asserts `productImageSrc` returns null for `https://` URLs — must be updated for the image fix |

Conventions in new tests: plain `test()` calls, relative `.ts` imports, fakes through `deps`, `globalThis` mocks restored in `finally`, vocabularies looped `as const`.

## Linting and Types

- ESLint 10 flat config (`eslint.config.mjs`, Next core-web-vitals + typescript, ignores `.next/`, `out/`, `build/`, `.claude/**`, `aidlc/**`); `npm run lint`; no CI enforcement. No Prettier yet (team plans it).
- Inline disables: `react-hooks/set-state-in-effect` (consent guard, upload, report, recommendations), `@next/next/no-img-element` (preview `<img>` with object URL).
- TypeScript strict, `noEmit`, `isolatedModules`, `allowImportingTsExtensions`, `@/*` alias.

## Documentation Quality

- `README.md`: good (run steps, structure table, AI-DLC workflow) but "Where things live" is stale, and line 58 still says the standard colour is black.
- `SPEC.md`: thorough; §8 omits `summary` that §11 returns; the file ends with empty duplicate §15 rows and a second §16 (PLAN task T-I covers the cleanup). §16 still lists the vision provider decision as open.
- `PLAN.md`, `tasks.csv`: detailed task IDs and dependencies (A3 depends on A1 and A2). `lib/` modules have good header comments that cite requirement IDs (FR, NFR).

## CI/CD

None (no `.github/`, no pipeline files, no Dockerfile). Manual check per README: `npm test && npm run lint && npm run build`. Deployment (E1) not started.

## Catalogue and Matching Data Quality (refreshed 2026-12-17)

- `scripts/validateCatalogue.ts` checks fields, vocabularies, tier-vs-price, duplicate ids and step presence; it does not check tiers are all present (despite its message), ingredient names against `INGREDIENT_IDS`, unknown fields, or what an `image_url` points to.
- **26 of 63 products now have `image_url`** — all absolute `https://` URLs pointing to brand or CDN hosts. The validator accepts any non-empty string; it does not validate URL form, reachability, or whether the URL contains a double query-string pattern (some entries in the catalogue have malformed `?rev=-1?w=500&...` query strings).
- Prices are approximate (`data/CATALOGUE_NOTES.md`).
- Ingredient lists are illustrative and snake_case; some names are not canonical IDs, so matching must go through `toIngredientId`.
- No product lists `fragrance` in `all_ingredients`; `candidates` therefore also uses the `fragrance_free` flag.
- Premium tier has one product per step. The concern and avoid tables are unreviewed (`INGREDIENT_MAP_REVIEWED = false`).
- New optional fields (`time_of_day`, `step_order`) added to some products; the validator ignores unknown fields so they are accepted without schema change.

## Quality of the Product Image Area (product-image-fix scan, 2026-12-17)

Ratings on the quick scale (good / fair / poor):

| Aspect | Rating | Evidence |
|---|---|---|
| Naming clarity | good | `productImageSrc`, `IN_APP_PATH`, `failedSrc` are clear; the DRAWINGS record is self-documenting |
| Function size | good | `productImageSrc` is 4 lines; `ProductImage` is 29 lines |
| Error handling | good | `onError` prevents infinite retry via `failedSrc` state; fallback drawing always renders |
| Test presence | fair | `productImageSrc` has a test (`recommendations.test.ts`) but `ProductImage` component has none; the existing test for `productImageSrc` will fail after the fix is applied (it asserts the current wrong behaviour) |
| Duplication | good | Single function `productImageSrc` is the authority for the URL check; `ProductImage` calls it; no duplication |
| Dead code | good | None in this area |

## Quality of the Analyze Area (real-analyze-endpoint scan)

Ratings on the quick scale (good / fair / poor), for the files read this run:

| Aspect | Rating | Evidence |
|---|---|---|
| Naming clarity | good | `lib/llm/*`, `recommendService.ts` self-documenting; header comments cite requirement IDs |
| Function size | fair | `handleSubmit` is 73 lines with seven concerns (`app/upload/page.tsx:153-225`); `recommend()` in the service is 85 lines but linear |
| Error handling | fair | Provider layer and service: fixed kinds, no leakage, catch-all. Upload page: every failure collapses to one message, error body unread |
| Test presence | good for server modules, poor for pages | see Not tested above |
| Duplication | fair | Gemini and Groq adapters repeat `asRecord`, `isAbortError` and the fetch/JSON skeleton; the `SkinAnalysis` type is duplicated in `lib/faceCheck.ts` and `app/report/page.tsx`; four versions of the analysis type |
| Dead code | fair | `?fail=quality` stub variant used by nothing; `scripts/run-tests.mjs` unused |

Reuse readiness for a vision route (what is and is not there): see `architecture.md`, "Analyze Endpoint Integration Points", and `dependencies.md`, "Change Impact: analyze endpoint".

## Technical Debt

Consent gaps listed in earlier scans (no gate, ungated routes, bypassing links) are resolved: `/consent`, `ConsentGuard` and `lib/consent.ts` exist. Spacing problems from the responsive-spacing scan are resolved by the shared layout classes. B4 resolved the recommend route, the provider layer, the server-only key naming and `.env.example`.

Rows about `/api/analyze`, the upload page, the report page and the provider layer predate PR #13 and PR #14 and were not re-checked at b1238a8.

| Debt Item | Severity | Location | Planned fix |
|---|---|---|---|
| Privacy page covers only the photo, is not called a "Privacy Policy", and does not say the photo goes to an outside AI provider (the adapters now send an image, seen by text search) | Medium | `lib/pages.ts:131-140`, `lib/consent.ts:18-26` | Team decision |
| Content sections hold plain paragraphs only: no list, no inline link | Low | `lib/pages.ts:8-11`, `app/_components/ContentPage.tsx:27-31` | None |
| `COPYRIGHT_OWNER` includes the product name, so the About intro reads "DailyFace by Trika Technologies makes DailyFace." | Low | `lib/site.ts:7`, `lib/pages.ts:61` | About text change (261217-about-us-content) |
| `productImageSrc` rejects all `https://` URLs; product images never show | High | `lib/recommendations.ts` lines 96-105 | This intent (product-image-fix) |
| `next.config.ts` missing `images.remotePatterns` for 13 external hosts | High | `next.config.ts` | This intent (product-image-fix) |
| `/api/analyze` is a stub, unauthenticated, consent-unaware, with no size limit | High | `app/api/analyze/route.ts` | Intent 261217-real-analyze-endpoint (A3, A4) |
| Dermatologist banner on the report ignores `severe` concerns (SPEC US-5 AC4, project safety rule) | High | `app/report/page.tsx:84` | None yet; `needsDermatologistBanner` has the rule |
| Consent is cleared before the request, so a retry after any API error redirects to `/consent` | High (for A5) | `app/upload/page.tsx:202`, `:155`, `:59` | Intent 261217-real-analyze-endpoint (A5) |
| Every upload failure shows one generic message; the `{error:{code,message}}` body is never read; no client timeout (US-4 AC3 is 20 s) | High (for A5) | `app/upload/page.tsx:204`, `:221-224` | Intent 261217-real-analyze-endpoint (A5) |
| `df_analysis` is written before the `usable` check, so a failed analysis (`skin_type: null`) can be opened on `/report` and `/recommendations` | Medium | `app/upload/page.tsx:206` vs `:210`; `app/report/page.tsx:49` | Intent 261217-real-analyze-endpoint (A5) |
| The retake message sits in the generic error panel; "Try again" keeps the same photo and gives no retake guidance (US-3 AC2) | Medium | `app/upload/page.tsx:210-219`, `:353` | Intent 261217-real-analyze-endpoint (A5) |
| Some `image_url` values in catalogue have malformed double query strings (`?rev=-1?w=500&...`) | Medium | `data/catalogue.json` (c006, c007, m009, m008) | Should be fixed before demo; `next/image` may reject them |
| No shared analysis type or contract validator; four local versions; PLAN A1 (`lib/contract.ts`, `mocks/`) not merged although A3 depends on it | Medium | report page, `lib/recommendations.ts`, `lib/recommend.ts`, `lib/recommendInput.ts` | Task A1 |
| Provider layer has no image input and fixes temperature at 0.2 (SPEC §8 wants 0); recommend-sized limits are in the service | Medium | `lib/llm/types.ts`, `gemini.ts:70`, `groq.ts:60`, `lib/recommendService.ts:31-37` | Intent 261217-real-analyze-endpoint |
| `readLimited` decodes text with a 32 KB default; unusable for photos | Medium | `lib/readLimited.ts` | Intent 261217-real-analyze-endpoint |
| Vision provider and its data-retention terms undecided; consent text promises no training use | Medium | SPEC §16, `lib/consent.ts` | Team decision |
| Static security test lists are hand-maintained; new server modules are unchecked until added | Medium | `__tests__/recommendSecurity.test.ts` | Add new modules |
| Stray `<<<<<<< HEAD` merge marker on line 1 of `.gitignore` | Low | `.gitignore:1` | Delete the line |
| `JSON.parse` of stored analysis without a guard | Medium | report and recommendations pages | None |
| `pickByStep` can omit a step, so sunscreen may be missing (US-6 AC6); template covers `why` only | Medium | `lib/recommend.ts` | Decide with B4 follow-up |
| In-memory daily cap and cache are per server instance (best effort on serverless) | Low | `lib/llm/budget.ts`, `cache.ts` | Accepted; provider's own cap is the hard limit |
| MediaPipe from CDN, unpinned `@latest`, no fallback | Medium | `lib/faceCheck.ts` | None |
| Ingredient map and concern tables unreviewed by BA/HR/PM | Medium | `lib/ingredientMap.ts` | Owner review before shipping |
| Written brand rule (black) contradicts the code (teal) | Medium | `README.md:58` | Team to confirm and correct |
| "No analysis found" shows briefly before storage is read | Low | report and recommendations pages | None |
| Mixed colours in the skin analysis block, "Swellness" wording | Low | `app/report/page.tsx` | None |
| Landmark result written to the browser console | Low | `app/upload/page.tsx:181` | None |
| Hex colours and a static inline `style`; deprecated `priority` prop | Low | `FaceScanIllustration.tsx`, `SiteHeader.tsx` | None |
| Inconsistent brand spelling ("Daily Face" in the report and SPEC, "DailyFace" in `DISCLAIMER`) | Low | `app/report/page.tsx`, `lib/site.ts` | None |
| SPEC §8 JSON omits `summary` that §11 and the stub return | Low | SPEC.md | None |
| No coverage instrumentation; no CI | Low | `package.json` | E1 (deploy only) |
| Singleton MediaPipe detector in module scope | Low | `lib/faceCheck.ts` | Accepted (ponytail) |
| `scripts/run-tests.mjs` unused; `npm test` relies on an old Node flag | Low | `package.json` | None |
