## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply** (read in full this run):
  - `app/report/page.tsx` (ReportPage)
  - `app/api/analyze/route.ts` (stub)
  - `app/globals.css` (brand tokens)
  - `lib/catalogue.ts`
  - `lib/ingredientMap.ts`
  - `lib/explanationGuard.ts`
  - `lib/site.ts` (layout class constants and links)
  - `__tests__/explanationGuard.test.ts` (head)
  - `__tests__/ingredientMap.test.ts` (head)
  - `__tests__/layout.test.ts` (head)
  - SPEC.md sections 6 (US-6), 7, 8, 9, 10, 11, 12; PLAN.md tasks A1 to C4
- **Skimmed only**:
  - rest of `app/` (upload page, consent, guide, `_components/`, content pages): only grep for `sessionStorage` keys
  - rest of `lib/` (`consent.ts`, `pages.ts`, `cameraCapture.ts`, `faceCheck.ts`, `resizeImage.ts`, `qualityMessages.ts`)
  - rest of `__tests__/`
  - `public/` (listing only), `package.json`, `next.config.ts`, `tsconfig.json`
  - outside the snapshot set, read for facts only and NOT claimed as analyzed: `data/catalogue.json` (44 products), `data/CATALOGUE_NOTES.md`, `scripts/validateCatalogue.ts` (head), `scripts/run-tests.mjs`
- **Left out**: `node_modules/`, `.next/`, `.claude/`, `aidlc/` (AI-DLC's own install and workspace), lockfile, `.git`.

### Packages Found
- dailyface — single Next.js app — TypeScript — Daily Face skin analysis and recommendations (hackathon prototype)

### Build System
- **Type**: npm scripts calling `node node_modules/next/dist/bin/next` (Turbopack); tests via `node --experimental-transform-types --test '__tests__/**/*.test.ts'`
- **Config Files**: `package.json`, `next.config.ts` (`cacheComponents: true`, `partialPrefetching: true`, turbopack rule for `@tailwindcss/turbopack` on `*.css`), `tsconfig.json` (`@/*` alias), `eslint.config.mjs`
- **Build Dependencies**: single package; no workspaces. Extra script: `npm run validate:catalogue` (`scripts/validateCatalogue.ts`).

### APIs Discovered
- Next.js route handler — `app/api/analyze/route.ts` — 1 (POST, stub: hardcoded happy JSON incl. `summary`, 800 ms delay, `?fail=quality`)
- `POST /api/recommend` — NOT present (SPEC section 11; PLAN B4). No `app/recommendations/` page either (PLAN C3).
- Page routes: `/`, `/consent`, `/upload/guide`, `/upload`, `/report`, `/faq`, `/about`, `/terms`, `/disclaimer`, `/privacy`.

### Analysis contract (SPEC section 8) and where it is typed
- SPEC section 8 JSON: `photo_quality{usable, reason}`, `skin_type`, `concerns[{type,severity,zones}]`, `sensitivity_flags`, `referral_flag`, `confidence`. SPEC section 11 adds `summary` to the response. The stub returns all of these (`summary` included; `null` on quality fail with `skin_type: null`).
- There is NO shared analysis type or validator in code (PLAN A1 not done; no zod). The only typing is a local, loose `type Analysis` and `type Concern` inside `app/report/page.tsx:6-15` (`skin_type: string`, `concerns[].type: string`, zones `string[]`; `photo_quality` omitted).
- The enum vocabularies live in `lib/catalogue.ts`: `SKIN_TYPES`, `CONCERN_TYPES` (same as section 8, comment says so). `SensitivityFlag` is typed in `lib/ingredientMap.ts` (`'redness' | 'irritation' | 'none'`). Severity, zones, confidence and photo-quality reason are typed nowhere shared (`lib/qualityMessages.ts` has `PhotoQualityReason`).
- Hand-off key: `sessionStorage['df_analysis']` written at `app/upload/page.tsx:167`, read at `app/report/page.tsx:25`.

### Catalogue and rules modules
- `lib/catalogue.ts`: `PRODUCT_STEPS`, `PRICE_TIERS`, `SKIN_TYPES`, `CONCERN_TYPES`, `CatalogueProduct`, `Catalogue`, `tierForPrice(price_inr)` (budget under 500, mid 500 to 1500 inclusive, premium above), matching US-6 AC1.
- `data/catalogue.json` (outside snapshot; read only): 44 products. Steps: cleanser 10, treatment 19, moisturiser 8, sunscreen 7. Tiers: budget 22, mid 18, premium 4. No `image_url` seen in the head.
- `lib/ingredientMap.ts` (B2, flagged UNREVIEWED via `INGREDIENT_MAP_REVIEWED = false`): 34 canonical `INGREDIENT_IDS`, `isIngredientId`, `INGREDIENT_SYNONYMS` (name to ID), `toIngredientId(name)` (returns a canonical ID, or a best-guess snake_case string the caller must check with `isIngredientId`), `LOOK_FOR` and `AVOID` tables per concern, and pure `lookFor(concerns)` and `avoid(concerns, sensitivityFlags)` (sorted, de-duplicated, drop unknown input, never throw). `lookFor` already subtracts the avoid union. This covers SPEC section 10 steps 1 and 2 (PLAN B3 first two functions).
- `lib/explanationGuard.ts` (B6): `guardExplanation(product, explanation, catalogue) -> {ok, unverifiedMentions}`. Pure; checks an LLM `why` mentions only ingredients in the product's own `all_ingredients` (vocabulary built from the whole catalogue, underscores to spaces). Fits after the LLM call in `/api/recommend`.
- Not present: `candidates`, `score`, `pickByStep` (PLAN B3 remainder), `/api/recommend` (B4), mock analyses (PLAN mentions "all 5 mocks"; none under `lib/` or `app/`), recommendation UI (C3, C4).
- Vocabulary mismatch to handle: `data/catalogue.json` ingredient strings are not the 34 canonical IDs. `key_ingredients` includes `ceramide_np`, `ceramide_3`, `centella_asiatica`, `peptide_complex`, `oat_extract`, `green_tea_extract`, `vitamin_e`, `avobenzone`, `mexoryl_400`, `titanium_dioxide`, `zinc_oxide`; `all_ingredients` includes `aqua`, `dimethicone`, `chamomile_extract`. Matching against `AVOID`/`LOOK_FOR` therefore must pass catalogue strings through `toIngredientId` (the synonym table covers `ceramide_np`, `ceramide_3`, `centella_asiatica`, `oat_extract`, `peptide_complex` is not in the table, so it maps to a non-canonical guess). `lib/catalogue.ts` types `key_ingredients: string[]` without tying them to `IngredientId`.

### Frameworks & Libraries
- Next.js 16.5.1 (App Router, Turbopack) — route handlers, `next/link`, `next/navigation`
- React 19.3.1 — UI; report is a client component
- Tailwind CSS 4.3.3 + `@tailwindcss/turbopack` — styling, tokens in `app/globals.css`
- @mediapipe/tasks-vision ^1.4.0 — face check in upload only
- No zod, no LLM SDK, no test-DOM tooling

### Brand and styling facts
- `app/globals.css`: `--brand` `#18181b` (dark mode `#fafafa`), `--brand-foreground`, `--brand-soft`, mapped under `@theme inline` to `bg-brand`, `text-brand-foreground`, `bg-brand-soft`. `body` font now `var(--font-geist-sans), Arial` (the earlier Arial-only override is gone).
- `app/report/page.tsx` still uses the zinc palette plus red, orange and yellow severity colours (`SEVERITY_COLOUR`); it does not use `bg-brand` yet. Severity colours are status colours, not an accent; do not extend them to recommendations.
- Shared layout constants in `lib/site.ts`: `CONTAINER_CLASS`, `PAGE_MAIN_CLASS`, `CARD_MAIN_CLASS` (`mx-auto w-full max-w-5xl px-4 py-4 sm:py-6`), `CARD_CLASS` (`w-full max-w-sm space-y-4 sm:max-w-md`). `__tests__/layout.test.ts` pins their padding (px-4, max-w-5xl, no `flex-1`, py within 4 / sm:6); a new page should reuse them.
- No inline `style` in the report page.

### Where recommendations plug in
- `app/report/page.tsx` bottom has the disclaimer line and an "Analyse another photo" link to `/consent`; a "See recommendations" link (PLAN C4) fits between concerns/sensitivity and the disclaimer. The report disclaimer text is "Daily Face gives cosmetic guidance, not a medical diagnosis." (two words), while `lib/site.ts` `DISCLAIMER` reads "DailyFace gives ..." and is shown in the footer.
- A new `app/recommendations/page.tsx` (client, reads `df_analysis`, same shape of "No analysis found" fallback as the report) calling `POST /api/recommend`; budget selector values `all/budget/mid/premium` (tiers from `PRICE_TIERS`, default all tiers per US-6 AC1).
- `ConsentGuard` wraps only `/upload` and `/upload/guide`; the report is not guarded (only the empty-state fallback).

### Test Coverage
- **Test Directories**: `__tests__/` (9 files, about 83 `test(` cases by grep): cameraCapture, consent, explanationGuard, ingredientMap, layout, pages, qualityMessages, resizeImage, site
- **Test Frameworks**: `node:test` + `node:assert/strict`; tests import `../lib/*.ts` with the `.ts` extension; several `site`/`layout`/`pages` tests grep source text for literals and class tokens
- **Coverage Config**: absent

### Code Quality Indicators
- **Linting**: ESLint 10 flat config (`eslint.config.mjs`, Next presets); `react-hooks/set-state-in-effect` disabled inline where sessionStorage is read after mount
- **CI/CD**: none found
- **Documentation**: README, SPEC.md, PLAN.md, `data/CATALOGUE_NOTES.md`; `lib/` modules carry header comments naming the requirement IDs (FR/BR/NFR)

### Technical Debt Signals
- No shared, validated analysis type (PLAN A1 open); `ReportPage` types are `string`-loose, so a recommend request would be untyped end to end.
- `/api/analyze` is a stub; `/api/recommend` absent.
- Ingredient map is unreviewed; catalogue ingredient names are not canonical IDs.
- `candidates`/`score`/`pickByStep` missing; SPEC section 10 step 5 says treatment top 1 to 2 while US-6 AC2 says 3 to 6 products total.
- SPEC section 8 does not list `summary` but section 11 and the stub include it.
- Disclaimer wording differs ("Daily Face" in report vs "DailyFace" in site constant).

## Handoff Summary
- **Intent-relevant finding**: The pure-rules half of US-6 exists (`lookFor`/`avoid` in `lib/ingredientMap.ts`, `tierForPrice` and types in `lib/catalogue.ts`, `guardExplanation` in `lib/explanationGuard.ts`, 44-product `data/catalogue.json`), but there is no `candidates`/`score`/`pickByStep`, no `/api/recommend`, no `/recommendations` page, no mock analyses, and no shared analysis type (only the loose local `Analysis` in `app/report/page.tsx:6-15`). The budget selector UI and the selection rules are net-new.
- **Risks / follow-up**:
  - Catalogue ingredient strings are not canonical IDs; run them through `toIngredientId` + `isIngredientId` before comparing with `AVOID`/`LOOK_FOR` (for example `peptide_complex` maps to a non-canonical guess), or the avoid filter (US-6 AC4) can silently miss products.
  - The ingredient map is flagged unreviewed (`INGREDIENT_MAP_REVIEWED = false`).
  - UI must use Tailwind v4 classes only, `bg-brand`/`text-brand-foreground`, no inline `style`; reuse `CARD_MAIN_CLASS`/`CARD_CLASS` from `lib/site.ts` (pinned by `__tests__/layout.test.ts`).
  - Next 16 `cacheComponents: true`: client page reading `sessionStorage` is fine (pattern in report); any server read of request data needs the cache rules.
  - US-6 AC6 (sunscreen always) and AC2 (3 to 6 products, grouped by step) need a defined behaviour when the catalogue has no candidate for a step after avoid and tier filters.
  - `data/` and `scripts/` sit outside the snapshot set; deep claims about them were not made.
