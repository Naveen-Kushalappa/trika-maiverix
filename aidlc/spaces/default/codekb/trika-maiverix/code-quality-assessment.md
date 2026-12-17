# Code Quality Assessment — trika-maiverix (Daily Face)

## Test Coverage

| Metric | Value |
|---|---|
| Test framework | Node.js built-in `node:test` + `node:assert/strict` |
| Test files | 13, flat in `__tests__/` (recount at commit 765b18c; `recommendationsPage.test.ts` is the addition) |
| Test command | `npm test` = `node --experimental-transform-types --test '__tests__/**/*.test.ts'`; `scripts/run-tests.mjs` is an unwired alternative runner |
| Coverage tooling | None configured; coverage % unknown |

Top-level `test(` calls per file (tests created in loops are not counted): ingredientMap 22, recommend 15, site 15, layout 11, consent 10, pages 8, recommendations 8, cameraCapture 6, explanationGuard 6, mockRecommend 6, resizeImage 5, qualityMessages 0 (looped only).

**Tested**: pure `lib/` logic — ingredient map and look-for/avoid tables, selection rules, recommendations view logic, the mock response, explanation guard, consent rules, quality/face-check message maps, `calcScale` boundaries, camera-capture helper, shared layout classes, site links and page text.

**Not tested**:
- `lib/faceCheck.ts` (needs browser globals)
- Rendered pages and components, including the recommendations page, `ProductCard` and `BudgetSelector`; `app/api/analyze/route.ts`
- No DOM or React test tooling (no jsdom, no Testing Library); no integration tests. Adding it conflicts with "zero new dependencies" (SPEC §15).

### What the recommendation tests fix in place

| File | Assertions a redesign must respect |
|---|---|
| `recommendations.test.ts` | Option values, labels and price bands; default `all`; step order and labels; six-product cap; empty-step flags and the exact text "No product in this budget"; out-of-tier label text; `₹1,500` format; banner for `referral_flag` or `severe` |
| `mockRecommend.test.ts` | Each product equals its catalogue entry plus a non-empty `why`; 3 to 6 products per choice; exactly one sunscreen; budget and mid stay in tier; premium has no treatment and a mid sunscreen; `why` names only that product's key ingredients |
| `layout.test.ts` | `CARD_CLASS` keeps `max-w-sm`, `sm:max-w-md`, `space-y-4`; `PAGE_MAIN_CLASS` and `CARD_MAIN_CLASS` padding limits. The recommendations page is not in its page lists |

`site.test.ts` and `pages.test.ts` match source text (for example `btn-get-started`, `href="/consent"`, `<HowItWorks`, `<StepIcon`, `<SiteHeader`, `<SiteFooter`, `<ContentPage`, the brand token lines in `globals.css`) and the exact link lists. `StepIcon` must not contain `<img` or `next/image`; that rule covers no other file.

## Linting and Types

- ESLint 10 flat config (`eslint.config.mjs`, Next core-web-vitals + typescript, ignores `.next/`, `out/`, `build/`, `.claude/**`, `aidlc/**`); `npm run lint`; no CI enforcement. No Prettier yet (team plans it).
- Inline disables: `react-hooks/set-state-in-effect` (consent guard, report, recommendations), `@next/next/no-img-element` (preview `<img>` with object URL).
- TypeScript strict, `noEmit`, `isolatedModules`, `allowImportingTsExtensions`, `@/*` alias.

## Documentation Quality

- `README.md`: good (run steps, structure table, AI-DLC workflow) but "Where things live" is stale (lists 3 `lib/` helpers), and line 58 still says the standard colour is black.
- `SPEC.md`: thorough; ends with empty duplicate §15 rows and a second §16 (line 298) (PLAN task T-I covers the cleanup).
- `PLAN.md`, `tasks.csv`: detailed task IDs and dependencies. `lib/` modules have good header comments that cite requirement IDs.

## CI/CD

None (no `.github/`, no pipeline files, no Dockerfile). Manual check per README: `npm test && npm run lint && npm run build`. Deployment (E1) not started.

## Catalogue and Matching Data Quality

- `scripts/validateCatalogue.ts` checks fields, vocabularies, tier-vs-price, duplicate ids and step presence; it does not check tiers are all present (despite its message), ingredient names against `INGREDIENT_IDS`, unknown fields, or what an `image_url` points to.
- All 44 products lack an image and a source address. Prices are approximate (`data/CATALOGUE_NOTES.md`).
- Ingredient lists are illustrative and snake_case; 18 distinct names are not canonical IDs, so matching must go through `toIngredientId`.
- No product lists `fragrance` in `all_ingredients`; `candidates` therefore also uses the `fragrance_free` flag.
- Premium tier has one product per step. The concern and avoid tables are unreviewed (`INGREDIENT_MAP_REVIEWED = false`).

## Testability of the Recommend Route (provider-recommend-api scan)

- Route handlers and pages have no tests, and no test mocks a global (`fetch` or otherwise). B4's provider layer would be the first code that needs a `globalThis.fetch` stub restored in `finally` (team convention).
- Keep decision logic (input narrowing, tier mapping, fallback ordering, guard application) in pure `lib/` modules so `node:test` can reach it; keep the route thin.
- `recommendationsPage.test.ts` and `mockRecommend.test.ts` are the only tests tied to the files B4 changes.
- Team posture for B4 is test-after (custom methodology: test-first only for B2, B3, B6).
- No CI exists, so `npm test && npm run lint && npm run build` is a local gate only.

## Technical Debt

Consent gaps listed in earlier scans (no gate, ungated routes, bypassing links) are resolved: `/consent`, `ConsentGuard` and `lib/consent.ts` exist. Spacing problems from the responsive-spacing scan are resolved by the shared layout classes. The header, footer, logo, step icons and content pages also exist now.

| Debt Item | Severity | Location | Planned fix |
|---|---|---|---|
| Dermatologist banner on the report ignores `severe` concerns (SPEC US-5 AC4, project safety rule) | High | `app/report/page.tsx:84` | None yet; `needsDermatologistBanner` has the rule |
| /api/recommend not implemented; the page shows the same picks for every analysis, so US-6 AC4 is not met yet | High | `lib/mockRecommend.ts` | Task B4 |
| /api/analyze is a stub, unauthenticated, consent-unaware | High | `app/api/analyze/route.ts` | Tasks A2-A4 |
| `.env.local` variables are `NEXT_PUBLIC_`-prefixed provider keys, contradicting server-only keys (SPEC §12, T8) | High | `.env.local` (local, untracked) | B4 / A2 naming decision |
| `pickByStep` can omit a step, so sunscreen may be missing (US-6 AC6) | Medium | `lib/recommend.ts` | Decide in B4 plan |
| `df_analysis` may hold a quality-fail object (`skin_type: null`) when `/recommendations` is opened directly | Medium | `app/upload/page.tsx`, `app/recommendations/page.tsx` | Route-side validation in B4 |
| Recommendations page uses zinc and red classes instead of brand tokens | Medium | `app/recommendations/page.tsx`, `ProductCard.tsx`, `BudgetSelector.tsx` | This intent |
| Written brand rule (black) contradicts the code (teal) | Medium | `README.md:58`, project rules | Team to confirm and correct |
| No product images or source addresses | Medium | `data/catalogue.json` | This intent |
| `JSON.parse` of stored analysis without a guard | Medium | report and recommendations pages | None |
| No shared analysis type or zod validation; three local versions | Medium | report page, `lib/mockRecommend.ts`, `lib/recommend.ts` | Task A1 |
| MediaPipe from CDN, unpinned `@latest`, no fallback | Medium | `lib/faceCheck.ts` | None |
| Ingredient map and concern tables unreviewed by BA/HR/PM | Medium | `lib/ingredientMap.ts` | Owner review before shipping |
| Whole catalogue is part of the browser bundle through the mock | Low | `lib/mockRecommend.ts` | Goes away with B4 |
| "No analysis found" shows briefly before storage is read | Low | report and recommendations pages | None |
| Mixed colours in the skin analysis block, "Swellness" wording | Low | `app/report/page.tsx` | None |
| Landmark result written to the browser console | Low | `app/upload/page.tsx:181` | None |
| Hex colours and a static inline `style`; deprecated `priority` prop | Low | `FaceScanIllustration.tsx`, `SiteHeader.tsx` | None |
| `df_analysis` written before `usable` check (prior scan) | Low | `app/upload/page.tsx` | None |
| Inconsistent brand spelling ("Daily Face" in the report and SPEC, "DailyFace" in `DISCLAIMER`) | Low | `app/report/page.tsx`, `lib/site.ts` | None |
| SPEC §8 JSON omits `summary` that §11 and the stub return | Low | SPEC.md, `app/api/analyze/route.ts` | None |
| No coverage instrumentation; no CI | Low | `package.json` | E1 (deploy only) |
| Singleton MediaPipe detector in module scope | Low | `lib/faceCheck.ts` | Accepted (ponytail) |
| `scripts/run-tests.mjs` unused; `npm test` relies on an old Node flag | Low | `package.json` | None |
