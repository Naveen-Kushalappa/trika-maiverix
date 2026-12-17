# Code Quality Assessment — trika-maiverix (Daily Face)

## Test Coverage

| Metric | Value |
|---|---|
| Test framework | Node.js built-in `node:test` + `node:assert/strict` |
| Test files | 32 in flat `__tests__/` at commit 4bf6751: 30 `*.test.ts` plus the `recommendFakes.ts` and `analyzeFakes.ts` helpers |
| Test command | `npm test` = `node --experimental-transform-types --test '__tests__/**/*.test.ts'`; `scripts/run-tests.mjs` is an unwired alternative runner |
| Coverage tooling | None configured; coverage % unknown |

No test was run during this scan. Top-level `test(` counts:

| Area | Files (count) |
|---|---|
| Analysis | `analyzeService` 21, `analyzeSummary` 15, `contract` 12, `analyzeUpload` 10, `analyzePrompt` 8, `analyzeOutcome` 8, `qualityMessages` 0 (looped only) |
| Provider layer and shared server | `llmProviders` 15, `llmConfigBudgetCache` 15, `recommendSecurity` 10, `readLimited` 9 |
| Recommendations | `recommendService` 29, `ingredientMap` 22, `recommendWhy` 21, `recommend` 19, `recommendInput` 14, `recommendations` 13, `routine` 7, `explanationGuard` 6, `recommendClient` 6, `recommendationsPage` 2 |
| Report | `reportRows` 9, `userEdits` 7 |
| Browser helpers | `consent` 10, `cameraCapture` 6, `resizeImage` 5 |
| Page and layout text | `site` 15, `layout` 11, `pages` 10, `brand-colors` 8 |

**Tested**: pure `lib/` logic, both services with fakes (providers, clock, timer, log), both LLM adapters against a fake `fetch`, config/budget/cache, body readers, the contract validator, the upload page's decision logic, the report's rows and edits, the browser client wrapper, and static security rules (server-only keys, client-reach, no `NEXT_PUBLIC_` secrets, `.env.example` names).

**Not tested**:
- `app/api/analyze/route.ts` and `app/api/recommend/route.ts` as running handlers (both are thin)
- `app/upload/page.tsx` and `app/report/page.tsx` behaviour (source-text checks only)
- `lib/faceCheck.ts` (needs browser globals)
- `app/_components/ProductImage.tsx` and the recommendations page markup
- Whether a real model reports a filter. Tests use canned answers only, and SPEC T3 (manual) covers dark, blurry, no-face and two-face photos, not filters
- No DOM or React test tooling (no jsdom, no Testing Library); no integration tests. Adding it conflicts with "zero new dependencies" (SPEC §15).

### Tests that fix today's filter behaviour

| Test | What it asserts |
|---|---|
| `contract.test.ts:171-183` | A usable answer with any known reason, `filter_detected` included, comes back with `reason: null` |
| `contract.test.ts:185-217` | An unusable answer with any of the five reasons becomes the fixed shape, whatever skin data came with it |
| `contract.test.ts:51-63` | Reason list and message keys are exactly the five SPEC codes |
| `analyzeOutcome.test.ts:35-41` | Every reason gives `retake`, its message, and nothing stored |
| `analyzeService.test.ts:244-261` | Every reason gives the fixed shape from one Gemini call, with no Groq call, logged as `unusable_photo` |
| `analyzePrompt.test.ts:15-34`, `:82-101` | The prompt and schema contain `filter_detected`; the sentence about filters is not checked |
| `qualityMessages.test.ts:9-14` | `filter_detected` has a non-empty message |

### About Us text checks

`__tests__/pages.test.ts` compares the whole About Us content with the supplied copy, so any text change needs a test change. `site.test.ts` pins the About and Privacy link labels, order and routes, not the text.

### Other test patterns to fit

| File | What it pins |
|---|---|
| `llmProviders.test.ts` | The exact request body and headers of both adapters (including default temperature 0.2, Gemini `thinkingConfig`, Groq `reasoning_effort`), failure mapping to the six kinds, no key or request text in a result |
| `recommendSecurity.test.ts` | Static lists `NEW_MODULES` (relative imports and `node:crypto` only, no default exports, no `process.env` or key names outside `lib/llm/config.ts`, no forwarding-header names) and the server-only lists; the upload page and `lib/analyzeOutcome.ts` reach no server module; no `NEXT_PUBLIC_*KEY|SECRET|TOKEN`; `.env.example` names with empty values |
| `analyzeService.test.ts`, `recommendService.test.ts` | Injected providers, clock, timer and log; deadlines and provider limits; closed log-line fields with no user data |
| `readLimited.test.ts` | 32768-byte limit, byte (not character) counting, ignored `Content-Length`, abort handling, multi-byte characters split across chunks |
| `layout.test.ts` | Shared layout classes; the report page has exactly two `<main className={CARD_MAIN_CLASS}>` |
| `pages.test.ts`, `site.test.ts`, `layout.test.ts` | Source-text checks with `readFileSync` and `assert.match` |
| `recommendations.test.ts` | `productImageSrc` accepts in-app paths and `http(s)://` URLs and rejects the rest; exact labels |

Conventions in new tests: plain `test()` calls, relative `.ts` imports, fakes through `deps`, `globalThis` mocks restored in `finally`, vocabularies looped `as const`.

## Linting and Types

- ESLint 10 flat config (`eslint.config.mjs`, Next core-web-vitals + typescript, ignores `.next/`, `out/`, `build/`, `.claude/**`, `aidlc/**`); `npm run lint`; no CI enforcement. No Prettier yet (team plans it).
- Inline disables: `react-hooks/set-state-in-effect` (consent guard, upload, report, recommendations), `@next/next/no-img-element` (preview `<img>` with object URL), `no-explicit-any` in three places of `contract.test.ts`.
- TypeScript strict, `noEmit`, `isolatedModules`, `allowImportingTsExtensions`, `@/*` alias.

## Documentation Quality

- `README.md`: good (run steps, structure table, AI-DLC workflow); its brand colour note is now teal and amber, matching the code.
- `SPEC.md`: thorough; §8 omits `summary` that §11 returns; the file ends with empty duplicate §15 rows and a second §16 that still shows settled decisions as open. §9 says an image address on another website shows a drawing, which no longer matches the code. Nothing describes a filter warning that lets the analysis continue.
- `PLAN.md`, `tasks.csv`: detailed task IDs and dependencies. `lib/` modules have good header comments that cite requirement IDs (FR, NFR).

## CI/CD

None (no `.github/` files tracked, no pipeline files, no Dockerfile). Manual check per README: `npm test && npm run lint && npm run build`. Deployment (E1) not started.

## Catalogue and Matching Data Quality (refreshed 2026-12-17)

- `scripts/validateCatalogue.ts` checks fields, vocabularies, tier-vs-price, duplicate ids and step presence; it does not check tiers are all present (despite its message), ingredient names against `INGREDIENT_IDS`, unknown fields, or what an `image_url` points to.
- **26 of 63 products have `image_url`** — all absolute `https://` URLs pointing to brand or CDN hosts. The validator accepts any non-empty string; it does not validate URL form, reachability, or whether the URL contains a double query-string pattern (some entries in the catalogue have malformed `?rev=-1?w=500&...` query strings).
- Prices are approximate (`data/CATALOGUE_NOTES.md`).
- Ingredient lists are illustrative and snake_case; some names are not canonical IDs, so matching must go through `toIngredientId`.
- No product lists `fragrance` in `all_ingredients`; `candidates` therefore also uses the `fragrance_free` flag.
- Premium tier has one product per step. The concern and avoid tables are unreviewed (`INGREDIENT_MAP_REVIEWED = false`).
- Optional fields (`time_of_day`, `step_order`) exist on some products; the validator ignores unknown fields so they are accepted without schema change. `lib/routine.ts` decides by ingredient, not by `time_of_day`.

## Quality of the Product Image Area (product-image-fix scan, updated after PR #15)

| Aspect | Rating | Evidence |
|---|---|---|
| Naming clarity | good | `productImageSrc`, `IN_APP_PATH`, `failedSrc` are clear; the DRAWINGS record is self-documenting |
| Function size | good | `productImageSrc` is 4 lines |
| Error handling | good | `onError` prevents infinite retry via `failedSrc` state; fallback drawing always renders |
| Test presence | fair | `productImageSrc` is tested, external URLs included; the component has no test |
| Duplication | good | One function decides the source |
| Dead code | good | None in this area |

## Quality of the Analyze, Upload and Report Area (filter-warning scan, 4bf6751)

| Aspect | Rating | Evidence |
|---|---|---|
| Naming clarity | good | Modules named by role; header comments cite requirement IDs |
| Function size | fair | `analyze()` in the service is 66 lines but linear; `ReportPage` is one component of about 360 lines with an inline edit panel |
| Error handling | good | Fixed codes and messages, strict validation on both sides, no leaked provider text. Exception: stored results are parsed without a guard |
| Test presence | good for `lib/`, poor for pages | See above |
| Duplication | fair | Gemini and Groq adapters repeat small helpers; `SkinAnalysis` is duplicated in `lib/faceCheck.ts` and `app/report/page.tsx`; the zone list exists in `contract.ts` and `recommendInput.ts` (a test keeps them equal); several analysis types |
| Dead code | good | The old stub switch is gone; `scripts/run-tests.mjs` is still unused |

## Technical Debt

Resolved since the earlier scans: the `/api/analyze` stub, the missing contract validator, image and temperature support in the provider layer, the unread error body, the missing client timeout, consent cleared before the request, `df_analysis` written before the usable check, the retake flow, the product image bug, README's brand colour, and the plain-paragraph limit of content pages.

| Debt Item | Severity | Location | Planned fix |
|---|---|---|---|
| A filter named by the model is dropped without telling the user, or ends the analysis | Medium | `lib/contract.ts:145-156`, `:170`; `lib/analyzePrompt.ts:36`, `:40` | This intent (filter-warning) |
| Dermatologist banner on the report ignores `severe` concerns (SPEC US-5 AC4, project safety rule) | High | `app/report/page.tsx:132` | None yet; `needsDermatologistBanner` has the rule |
| An old `df_skin_analysis` stays when the new browser-side read fails, so rows from an earlier photo can show | Medium | `app/upload/page.tsx:282-284` | None |
| Privacy page covers only the photo, is not called a "Privacy Policy", and does not say the photo goes to an outside AI provider | Medium | `lib/pages.ts`, `lib/consent.ts` | Team decision |
| Some `image_url` values in catalogue have malformed double query strings (`?rev=-1?w=500&...`) | Medium | `data/catalogue.json` (c006, c007, m009, m008) | Should be fixed before demo; `next/image` may reject them |
| SPEC §9 and the code disagree on external product images | Low | `SPEC.md:184`, `lib/recommendations.ts:97-106` | None |
| Groq's data-retention terms and image support depend on a live check; consent text promises no training use | Medium | SPEC §16, `lib/consent.ts` | Team decision |
| `/api/analyze` is unauthenticated and consent-unaware, with a global cap but no per-caller limit | Medium | `app/api/analyze/route.ts` | None |
| Static security test lists are hand-maintained; new server modules are unchecked until added | Medium | `__tests__/recommendSecurity.test.ts` | Add new modules |
| `JSON.parse` of stored analysis without a guard | Medium | `app/report/page.tsx:73`, `:80`; `app/recommendations/page.tsx:35` | None |
| `pickByStep` can omit a step, so sunscreen may be missing (US-6 AC6) | Medium | `lib/recommend.ts` | Open |
| MediaPipe from CDN, unpinned `@latest`, no fallback | Medium | `lib/faceCheck.ts` | None |
| Ingredient map and concern tables unreviewed by BA/HR/PM | Medium | `lib/ingredientMap.ts` | Owner review before shipping |
| Stray `<<<<<<< HEAD` merge marker on line 1 of `.gitignore` | Low | `.gitignore:1` | Delete the line |
| In-memory daily caps and cache are per server instance (best effort on serverless) | Low | `lib/llm/budget.ts`, `cache.ts` | Accepted; provider's own cap is the hard limit |
| "No analysis found" shows briefly before storage is read | Low | report and recommendations pages | None |
| "Swellness" wording | Low | `lib/reportRows.ts:38` | None |
| Landmark result written to the browser console | Low | `app/upload/page.tsx:223` | None |
| Hex colours and a static inline `style`; deprecated `priority` prop | Low | `FaceScanIllustration.tsx`, `SiteHeader.tsx` | None |
| Inconsistent brand spelling ("Daily Face" in the report and SPEC, "DailyFace" in `DISCLAIMER`) | Low | `app/report/page.tsx:399`, `lib/site.ts` | None |
| SPEC §8 JSON omits `summary` that §11 and the route return | Low | SPEC.md | None |
| No coverage instrumentation; no CI | Low | `package.json` | Team plans a PR workflow |
| Singleton MediaPipe detector in module scope | Low | `lib/faceCheck.ts` | Accepted (ponytail) |
| `scripts/run-tests.mjs` unused; `npm test` relies on an old Node flag | Low | `package.json` | None |
