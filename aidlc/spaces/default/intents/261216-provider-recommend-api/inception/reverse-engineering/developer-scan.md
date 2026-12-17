## Developer Code Scan Results

Intent: provider-recommend-api (PLAN B4). Focused scan, Standard depth, snapshot head 765b18cccd775853524841b000aa63a4fde6f898.

### Scan Coverage
- **Analyzed deeply**:
  - lib/recommend.ts
  - lib/recommendations.ts
  - lib/mockRecommend.ts
  - lib/catalogue.ts
  - lib/ingredientMap.ts (exports and signatures only; tables not re-read)
  - lib/explanationGuard.ts
  - app/api/analyze/route.ts
  - app/recommendations/page.tsx
  - app/_components/BudgetSelector.tsx
  - app/_components/ProductCard.tsx
  - data/catalogue.json (shape, first entries; count 44 confirmed by script)
  - package.json
  - __tests__/mockRecommend.test.ts, __tests__/recommend.test.ts, __tests__/explanationGuard.test.ts, __tests__/recommendationsPage.test.ts (heads and conventions)
  - tsconfig.json, next.config.ts (read for the alias and config; outside the snapshot paths, so cited as supporting evidence, not recorded as deep coverage)
- **Skimmed only**:
  - lib/ (other modules: cameraCapture, consent, faceCheck, pages, qualityMessages, resizeImage, site) by file listing and line counts
  - __tests__/ (the other nine test files) by listing and line counts
  - app/upload/page.tsx and app/report/page.tsx via grep for the sessionStorage keys only
  - SPEC.md sections 8, 10, 11, 12, 13 and PLAN.md B4/B6/I1 rows, for contract comparison
  - .env.local, by variable NAMES only (values never read into this record)
- **Left out**: node_modules/, .next/, .claude/, aidlc/ (except the existing code KB), .mcp.json, public/, other app/ pages.

### Packages Found
- dailyface — single Next.js package (no workspaces) — TypeScript — web app plus route handlers
- No `lib/llm*`, `lib/providers*`, `app/api/recommend/` or `.env.example` exists yet (all are B4 creations).

### Build System
- **Type**: npm scripts over Next.js 16.5.1 (Turbopack); tests via Node's built-in runner
- **Config Files**: package.json, tsconfig.json, next.config.ts, eslint.config.mjs
- **Scripts**: `dev`, `build`, `start` (all `node node_modules/next/dist/bin/next ...`), `lint` (`eslint`), `test` (`node --experimental-transform-types --test '__tests__/**/*.test.ts'`), `validate:catalogue`
- **tsconfig**: strict, `moduleResolution: bundler`, `allowImportingTsExtensions`, `resolveJsonModule`, path alias `@/*` -> `./*`
- **next.config.ts**: `cacheComponents: true`, `partialPrefetching: true`, a Turbopack CSS rule; no `images`, no `serverExternalPackages`, no env block

### APIs Discovered
- Route handler: `POST /api/analyze` — `app/api/analyze/route.ts` — 1 method, STUB. Style: `import type { NextRequest } from 'next/server'`, `export async function POST(req: NextRequest)`, returns `Response.json(data)` (the web `Response`, not `NextResponse`), reads `req.nextUrl.searchParams`, simulates latency with `setTimeout`, no try/catch, no validation, no error envelope, no `runtime`/`dynamic` exports. A leading `// ponytail:` comment marks the simplification.
- `POST /api/recommend` — absent (this intent builds it). SPEC §11: request `{ analysis, budget_tier? }`, response `{ products: [{ ...catalogueItem, why }] }`, errors `{ "error": { "code", "message" } }`.

### Matching and view contracts B4 builds on
- `lib/recommend.ts` (pure; imports only `./catalogue.ts` and `./ingredientMap.ts`):
  - `AnalysisInput { skin_type: SkinType; concerns: ReadonlyArray<{ type: string; severity: Severity }>; sensitivity_flags: readonly SensitivityFlag[] }`; `Severity = 'mild' | 'moderate' | 'severe'`
  - `PickedProduct = CatalogueProduct & { outside_budget: boolean }`
  - `candidates(analysis, catalogue, budgetTier?) -> CatalogueProduct[]`: filters skin type, tier, `fragrance_free === false` when `fragrance` is avoided, and any `all_ingredients` entry on the avoid list (via `toIngredientId`). Catalogue order. Tolerant of unknown concerns/severities; never throws.
  - `score(product, analysis) -> number`
  - `pickByStep(candidates, analysis, { budgetTier }?) -> PickedProduct[]`: one pick per step in `PRODUCT_STEPS` order, a second treatment only when it covers another concern (needs 2+ concerns). Its doc says to pass candidates computed WITHOUT a tier so it can fall back to other tiers and flag them `outside_budget`. A step with no candidate is omitted (safety is never relaxed), so a response can have fewer than four steps and sunscreen can be absent (SPEC §6 US-6 AC6 says sunscreen always).
  - `pickByStep` returns copies (`{ ...product, outside_budget }`), so the extra key `outside_budget` is present on every picked object; SPEC §11 does not list it.
- `lib/ingredientMap.ts` exports: `INGREDIENT_IDS`, `IngredientId`, `isIngredientId`, `INGREDIENT_SYNONYMS`, `toIngredientId`, `INGREDIENT_MAP_REVIEWED` (false), `INGREDIENT_MAP_SOURCES`, `SensitivityFlag ('redness' | 'irritation' | 'none')`, `LOOK_FOR`, `AVOID`, `lookFor(concerns)`, `avoid(concerns, flags)`.
- `lib/explanationGuard.ts`: `guardExplanation(product, explanation, catalogue) -> GuardResult { ok: boolean; unverifiedMentions: string[] }`. Its header comment names B4's `/api/recommend` as its consumer. It only detects ingredient names that appear in the catalogue vocabulary but not in this product's own `all_ingredients`; it does not check product names, brands or numbers, and does not bound length (US-6 AC5 says 1 to 2 sentences).
- `lib/catalogue.ts`: `PRODUCT_STEPS`, `PRICE_TIERS`, `SKIN_TYPES`, `CONCERN_TYPES`, unions, `CatalogueProduct` (id, name, brand, step, price_inr, tier, skin_types, key_ingredients, all_ingredients, targets, fragrance_free, optional image_url), `Catalogue`, `tierForPrice`.
- `data/catalogue.json`: bare array of 44 `CatalogueProduct` objects. It is imported in `lib/mockRecommend.ts` with `import catalogueData from '../data/catalogue.json' with { type: 'json' }`, which works under both Node type-stripping and the Next bundler.
- `lib/mockRecommend.ts`:
  - `RecommendAnalysis { skin_type: string; concerns: { type: string; severity: string; zones: string[] }[]; sensitivity_flags: string[]; referral_flag: boolean; confidence: string; summary: string | null }` (all loose strings)
  - `RecommendResponse { products: RecommendedProduct[] }`
  - `getRecommendations(analysis, budgetTier: BudgetChoice = 'all'): Promise<RecommendResponse>`: fixed picks per choice, `WHY` table, ignores the analysis. This is the ONLY function the page calls from the mock.
- `lib/recommendations.ts`: `BudgetChoice = 'all' | PriceTier`; `RecommendedProduct = CatalogueProduct & { why: string }`; `DEFAULT_BUDGET`; `MAX_PRODUCTS = 6`; `BUDGET_OPTIONS`; `buildStepSections` (cap of six, step order, keeps `outside_budget`-agnostic); `outOfTierLabel`; `needsDermatologistBanner`.
- Budget choice to tier mapping: there is no mapping function. The page passes `choice` (`'all'` or a tier) straight to `getRecommendations`; the mock indexes `PICKS[budgetTier]`. A real route must turn `'all'` into "no tier" (SPEC §11 `budget_tier?` is optional) and must send `budget | mid | premium` as is. `ProductCard` shows a band pill from `outOfTierLabel(product, choice)`, computed from the product's own tier, not from `outside_budget`.
- SPEC §11 shape vs the mock: `{ products: [{ ...catalogueItem, why }] }` matches `RecommendResponse` exactly (catalogue entry plus `why`). The only deviation a B4 route could introduce is the extra `outside_budget` key from `pickByStep`, which the page and types ignore. Not a contract break, but strip it or keep it deliberately.

### Page behaviour (app/recommendations/page.tsx, client component)
- Reads `sessionStorage.getItem('df_analysis')` in an effect after mount and `JSON.parse`s it with no guard or validation (a corrupt value throws in the effect).
- Calls `getRecommendations(analysis, choice)` in an effect keyed on `[analysis, choice, attempt]`; a `current` flag drops stale answers; states `loading | ready | error`; error text "We could not load products. Please try again." with a Try again button (`attempt` counter). Nothing inspects an HTTP status; any rejected promise gives the error view.
- Imports `getRecommendations` and the `RecommendAnalysis` type from `@/lib/mockRecommend`. The swap is one import plus one function body (a `fetch('/api/recommend', ...)` wrapper that throws on non-ok). `needsDermatologistBanner(analysis)` runs on the stored analysis, so the safety banner works with no server involvement.
- Error cases the route must make visible to the page: anything non-2xx must reject, otherwise the page would render `undefined.products`.

### Two analysis shapes in sessionStorage
- `df_analysis`: the SPEC §8 JSON (+ `summary`) returned by `/api/analyze`. This is what the recommendations page reads and what `/api/recommend` expects.
- `df_skin_analysis`: a separate optional browser-side MediaPipe result (skin colour, acne, pores, dark spots, redness, swelling) written at `app/upload/page.tsx:208`, read only by the report page. It is NOT the §8 shape and must never be sent to `/api/recommend`. Evidence: grep of `df_skin_analysis` shows only upload and report pages.
- `df_analysis` is written before the `photo_quality.usable` check, so a quality-fail object (`skin_type: null`, `concerns: []`) can be in storage when a user opens `/recommendations` directly. The route must reject `skin_type: null` with a 400-class error rather than assume a valid skin type.

### Frameworks & Libraries
- next 16.5.1; react / react-dom 19.3.1; @mediapipe/tasks-vision ^1.4.0
- Dev: tailwindcss and @tailwindcss/turbopack 4.3.3, typescript ^5, eslint ^10, eslint-config-next 16.5.1, @types/node ^20, @types/react ^19, @types/react-dom ^19
- No LLM SDK (no @google/genai, groq-sdk, openai), no zod, no HTTP client library. Node's global `fetch` is available in route handlers; SPEC §15 records a "zero new dependencies" posture. Node 22+ is required for the test script (Node 20 types in `@types/node`).

### Environment variables
- No `process.env` read exists anywhere in `app/`, `lib/`, `__tests__/` or `scripts/`.
- `.gitignore` ignores `.env*` (matched at `.gitignore:35`); `.env.local` exists locally and is untracked. No `.env.example` exists (PLAN A2 owns it).
- `.env.local` defines exactly two variables, and both carry the `NEXT_PUBLIC_` prefix: `NEXT_PUBLIC_GROQ_API_KEY` and `NEXT_PUBLIC_GEMINI_API_KEY`. Next.js inlines any `NEXT_PUBLIC_*` variable that code references into the browser bundle. This conflicts with SPEC §12 ("API keys only in server-side environment variables"), SPEC §13 T8, and the project rule against exposing provider keys in the browser bundle. Server-only names (for example `GEMINI_API_KEY`, `GROQ_API_KEY`) are the safe pattern; reading the `NEXT_PUBLIC_` names from server code works at runtime but any accidental client import would leak them. (Values were not read into this record.)

### Test Coverage
- **Test Directories**: `__tests__/` (13 files, flat, one per `lib/` module, plus three that read source text)
- **Test Frameworks**: `node:test` with `node:assert/strict`; no mocking library, no DOM tooling
- **Conventions seen**: `import { test } from 'node:test'`; plain `test()` with no `describe`; relative imports with the `.ts` extension; fixtures built inline as typed objects (`recommend.test.ts` has a `product(over)` factory); the catalogue loaded with `readFileSync('data/catalogue.json')` and cast; `as const satisfies` for vocabularies; source-text assertions through `readFileSync(new URL('../x', import.meta.url))`. Per team memory, globals such as `fetch` are mocked on `globalThis` and restored in `finally`; no current test does this yet, so B4's provider tests would be the first.
- **Existing tests B4 touches**: `__tests__/mockRecommend.test.ts` imports `getRecommendations` and `RecommendAnalysis` from `lib/mockRecommend.ts` (6 tests); deleting or renaming the mock breaks it unless the test is moved. `recommendationsPage.test.ts` reads `app/recommendations/page.tsx` for banned colour classes and inline `style` only, so a fetch swap does not affect it. `explanationGuard.test.ts` covers the guard in isolation.
- **Coverage Config**: absent (team waives a coverage floor)
- Route handlers and pages have no automated tests; a route's logic is therefore testable only if kept in a pure `lib/` module.

### Code Quality Indicators
- **Linting**: ESLint 10 flat config, `npm run lint`
- **CI/CD**: none (no `.github/`)
- **Documentation**: README documents server-only key rule (`README.md:18`, `README.md:66`); `lib/` headers cite SPEC and FR IDs

### Technical Debt Signals
- `/api/analyze` is a stub with a `ponytail` comment, no validation and no error envelope; B4 will set the first real error-envelope precedent.
- `app/recommendations/page.tsx` parses `df_analysis` unguarded.
- Three local analysis types (`RecommendAnalysis`, `AnalysisInput`, report's `Analysis`); no zod and no `lib/contract.ts` (PLAN A1 open). `RecommendAnalysis.skin_type` is `string` but `AnalysisInput.skin_type` is `SkinType`, so the route needs a runtime narrowing step.
- `pickByStep` can omit a step; no code path guarantees sunscreen.
- `INGREDIENT_MAP_REVIEWED = false`.
- The whole catalogue reaches the browser bundle through `lib/mockRecommend.ts`; the route removes that.
- `NEXT_PUBLIC_`-prefixed key names in `.env.local` (above).

## Handoff Summary
- **Intent-relevant finding**: The pieces for SPEC §10 steps 1 to 5 and the guard already exist as pure modules, and the response shape `{ products: [{ ...catalogueItem, why }] }` already matches `RecommendResponse` in `lib/mockRecommend.ts:17-19`; the page swap is one import and one function (`app/recommendations/page.tsx:7-8,31`). The route still has to: narrow the loose analysis to `AnalysisInput` and reject `skin_type: null` or malformed bodies; map the page's `'all'` to "no tier"; call `candidates` WITHOUT a tier and pass `budgetTier` to `pickByStep`; call an LLM only for the chosen products; run `guardExplanation` per product and use a fixed fallback `why` on failure or timeout; return the SPEC §11 error envelope with non-2xx status so the page's error view and retry work.
- **Risks / follow-up**: (1) `.env.local` names are `NEXT_PUBLIC_GROQ_API_KEY` and `NEXT_PUBLIC_GEMINI_API_KEY`, which conflicts with the server-only-keys rule and test T8; the provider layer must be `server-only` and the naming decision belongs to the plan. (2) No LLM SDK is installed; "zero new dependencies" favours plain `fetch` to the Gemini and Groq REST endpoints. (3) `next.config.ts` sets `cacheComponents: true`; the route handler must stay dynamic (a POST handler is) and read the body inside the handler. (4) `pickByStep` may omit steps (sunscreen can vanish), and `outside_budget` is an extra response key. (5) `mockRecommend.test.ts` and `RecommendAnalysis` are imported from the mock; if the mock is retired, relocate the type and test deliberately. (6) The 5 s recommendations budget (SPEC §12) constrains LLM timeouts and fallback ordering (Gemini then Groq then fixed text). (7) `df_skin_analysis` is a different shape; do not send it.
