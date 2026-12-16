## Developer Code Scan Results

Focused scan for intent `matching-functions` (B3: pure `candidates`, `score`, `pickByStep` per SPEC.md §10 steps 3-5). Read-only static scan; nothing was built or run. Snapshot head: a195d089aa63f1ca0becc51cc09b833af6e5fec9.

### Scan Coverage
- **Analyzed deeply**:
  - lib/ingredientMap.ts
  - lib/catalogue.ts
  - lib/consent.ts
  - data/catalogue.json (shape, counts, ingredient vocabulary)
  - data/CATALOGUE_NOTES.md (first 30 lines)
  - scripts/validateCatalogue.ts
  - scripts/run-tests.mjs
  - __tests__/ingredientMap.test.ts (test names, imports, conventions)
  - eslint.config.mjs
- **Skimmed only**:
  - lib/cameraCapture.ts, lib/faceCheck.ts, lib/qualityMessages.ts, lib/resizeImage.ts (file sizes and existence only; covered by the previous store)
  - __tests__/cameraCapture.test.ts, __tests__/consent.test.ts, __tests__/qualityMessages.test.ts, __tests__/resizeImage.test.ts (test counts only)
- **Left out**: node_modules/, .next/, and AI-DLC's own `.claude/`, `aidlc/` (the code KB read only), `.mcp.json`. `app/`, `public/`, SPEC.md and PLAN.md were outside the snapshot paths; SPEC.md §8 to §10 was read only for context.

### Packages Found
- dailyface (root package, unchanged) — Next.js app — TypeScript — Daily Face skin analysis and recommendations.
- lib/ingredientMap.ts — pure module — TypeScript — ingredient IDs, name-to-ID lookup, per-concern look-for/avoid tables.
- lib/catalogue.ts — pure module — TypeScript — product types, vocabularies, `tierForPrice`.
- lib/consent.ts — pure module — TypeScript — consent storage rules (exists now; the old store said no consent code existed).
- data/catalogue.json — data — JSON — 44 products.

### Build System
- **Type**: npm scripts around Next 16 and Node's type stripping.
- **Config Files**: package.json, tsconfig.json, next.config.ts, eslint.config.mjs, scripts/run-tests.mjs.
- **Build Dependencies**: `npm test` runs `node --experimental-transform-types --test '__tests__/**/*.test.ts'` directly; scripts/run-tests.mjs (adds the flag only when Node still knows it, accepts file paths) is NOT wired into package.json. `npm run validate:catalogue` runs scripts/validateCatalogue.ts. package.json has no `"type": "module"`, so Node prints a module-type reparse warning when running `.ts` files.

### APIs Discovered
- lib/ingredientMap.ts public surface (all named exports):
  - `INGREDIENT_IDS` (frozen tuple of 34 snake_case IDs), type `IngredientId`.
  - `isIngredientId(value: string): value is IngredientId` — case-sensitive, never throws.
  - `toIngredientId(name: string): string` — normalise (lower-case, non a-z0-9 to space), try synonym map, strip bracketed notes and retry, else best-guess snake_case; returns `''` for empty. The result may be non-canonical, so callers must check with `isIngredientId`.
  - `INGREDIENT_SYNONYMS: ReadonlyArray<readonly [string, IngredientId]>` (about 110 pairs).
  - `LOOK_FOR`, `AVOID`: `Readonly<Record<ConcernType, readonly IngredientId[]>>`, frozen, rows alphabetical, all nine concerns keyed.
  - type `SensitivityFlag = 'redness' | 'irritation' | 'none'`.
  - `lookFor(concerns: readonly ConcernType[]): IngredientId[]` — union of LOOK_FOR rows minus union of AVOID rows of the same concerns, sorted by code unit, de-duplicated, fresh array, unknown input dropped.
  - `avoid(concerns, sensitivityFlags): IngredientId[]` — union of AVOID rows, plus `fragrance` when a flag is `redness` or `irritation`; sorted, fresh array.
  - `INGREDIENT_MAP_REVIEWED = false` and `INGREDIENT_MAP_SOURCES`: the maps are explicitly UNREVIEWED by the BA/HR/PM owners.
  - Only import: `./catalogue.ts` (`CONCERN_TYPES`, `ConcernType`).
- lib/catalogue.ts public surface:
  - `PRODUCT_STEPS = ['cleanser','treatment','moisturiser','sunscreen']`, `PRICE_TIERS = ['budget','mid','premium']`, `SKIN_TYPES = ['oily','dry','combination','normal']`, `CONCERN_TYPES` (9 values, same as SPEC §8) and matching union types.
  - `interface CatalogueProduct { id, name, brand, step, price_inr, tier, skin_types: SkinType[], key_ingredients: string[], all_ingredients: string[], targets: ConcernType[], fragrance_free: boolean, image_url? }`, `type Catalogue = CatalogueProduct[]`.
  - `tierForPrice(price_inr)`: under 500 budget, 500 to 1500 inclusive mid, above 1500 premium.
  - There is NO severity type, no `Analysis` type and no loader for data/catalogue.json in lib/. lib/contract.ts does not exist (task A1 not merged); SPEC.md §8 is the analysis contract (severity `mild|moderate|severe`, `skin_type`, `concerns[]`, `sensitivity_flags`).
- SPEC §10 steps 3 to 5 as written: candidates = skin_types includes analysis.skin_type AND no all_ingredients item in avoid AND (budget_tier empty OR tier equals it); score = +3 per concern in targets weighted by severity (mild 1, moderate 2, severe 3) plus +1 per key_ingredient in look_for; pick top per step (treatment top 1 to 2; cleanser, moisturiser, sunscreen always).

### Frameworks & Libraries
- Next.js 16.5.1, React 19.3.1, @mediapipe/tasks-vision ^1.4.0, Tailwind 4.3.3, TypeScript ^5, ESLint ^10 with eslint-config-next 16.5.1 (unchanged). No new runtime dependency; B3 code needs none (pure TS).

### Test Coverage
- **Test Directories**: `__tests__/` (flat, one file per lib module): cameraCapture (6 tests), consent (10), ingredientMap (22), qualityMessages (2 loops over the vocabularies), resizeImage (5).
- **Test Frameworks**: `node:test` + `node:assert/strict`; plain top-level `test(...)` calls, no `describe`; lib modules imported by relative path with `.ts`; test names cite requirement IDs (FR/BR/NFR); the ingredientMap test reads `data/catalogue.json` via `readFileSync('data/catalogue.json')` (cwd-relative) to check catalogue names resolve.
- **Coverage Config**: absent. Team waives the 80% floor; test-first is the posture for B2/B3/B6.

### Code Quality Indicators
- **Linting**: ESLint flat config (`eslint.config.mjs`): `eslint-config-next` core-web-vitals + typescript; ignores `.next/`, `out/`, `build/`, `next-env.d.ts`, `.claude/**`, `aidlc/**`. No Prettier yet.
- **CI/CD**: none (`.github/` absent). Manual: `npm test && npm run lint && npm run build`.
- **Documentation**: lib/ingredientMap.ts has strong header and per-function doc comments with FR/BR references; lib/catalogue.ts cites SPEC sections; data/CATALOGUE_NOTES.md says prices and ingredient lists are approximate and illustrative.

### Technical Debt Signals
- Catalogue data facts (computed statically from data/catalogue.json, not by running code):
  - 44 products; ids c001 onward; every product has the 11 required fields and none carries `image_url`.
  - By step: cleanser 10, treatment 19, moisturiser 8, sunscreen 7.
  - By tier: budget 22, mid 18, premium 4 (treatment 6/12/1, cleanser 7/2/1, moisturiser 4/3/1, sunscreen 5/1/1). Premium tier is thin: premium has one product per step, so a premium filter leaves exactly one candidate per step before skin-type and avoid filtering, and can leave a step empty.
  - `fragrance_free` is true for 34 products; no product lists `fragrance` in `all_ingredients`, so the `avoid` rule for fragrance never fires through ingredient names on current data. The `fragrance_free` boolean is the only fragrance signal in the data.
  - `all_ingredients` entries are already snake_case, not INCI. 18 distinct entries are not canonical IDs (e.g. aqua, dimethicone, chamomile_extract, vitamin_e, shea_butter, zinc_oxide, titanium_dioxide, ceramide_np, ceramide_3, centella_asiatica, peptide_complex, oat_extract). Some resolve through `toIngredientId` synonyms (ceramide np, ceramide 3, centella asiatica, oat extract have synonym rows); others deliberately have no concept. The avoid check must therefore compare through `toIngredientId` (and `isIngredientId`) rather than raw string equality, or missed matches follow (for example `shea_butter` is not mapped to `heavy_occlusives`; only `heavy shea butter` is).
  - `key_ingredients` are non-empty for every product and the validator requires each to appear in `all_ingredients`; they are mostly canonical IDs but this is not validated against `INGREDIENT_IDS`.
- scripts/validateCatalogue.ts checks field types, vocabularies, tier-vs-price agreement, duplicate ids and that every step appears. Its success message says "all required steps and tiers represented" but tiers are not checked. It does not check ingredient IDs against `INGREDIENT_IDS`.
- The ingredient map and the concern tables are flagged UNREVIEWED (`INGREDIENT_MAP_REVIEWED = false`).
- scripts/run-tests.mjs is unused by npm scripts; `npm test` depends on a Node 22/23-era flag (`--experimental-transform-types`) that newer Node versions no longer accept.
- Store staleness: the previous code KB said "no consent code exists"; lib/consent.ts and consent.test.ts are now present.

## Handoff Summary
- **Intent-relevant finding**: B3 builds on `lookFor`/`avoid` (lib/ingredientMap.ts:351,362) and `CatalogueProduct` (lib/catalogue.ts:27). Everything B3 needs is exported except a severity type and an analysis input type (lib/contract.ts missing, SPEC §8 is the contract), and a catalogue loader (data/catalogue.json is a bare JSON array of 44 products). Raw `all_ingredients` strings are not IDs, so avoid matching needs `toIngredientId` plus `isIngredientId` per item.
- **Risks / follow-up**: (1) `fragrance` never appears in any `all_ingredients`, so fragrance filtering through the avoid list is a no-op on current data; `fragrance_free` is available if the design wants it, but SPEC §10 does not use it. (2) Premium tier has one product per step; an empty step must be a defined outcome. (3) Concern tables are unreviewed and `lookFor` already subtracts avoid rows, but `candidates` uses `avoid` (with the sensitivity fragrance addition), so the two functions' inputs differ by design. (4) Keep `lib/` pure: no React/Next imports, named exports only, `.ts` extension imports, a `__tests__/<module>.test.ts` file, test-first for B3 per team practice. (5) Do not change the SPEC §8 contract; define severity weights locally or take them from A1 when merged.
