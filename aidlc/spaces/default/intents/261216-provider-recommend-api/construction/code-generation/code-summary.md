# Code Summary — B4 recommend route and AI provider layer

## What was built

`POST /api/recommend` now returns the B3-chosen products with a `why` sentence for each. Gemini is asked first, then Groq, then template sentences; the route always answers 200 for a valid analysis. The recommendations page calls the real route and the mock is gone. No new dependency.

| Module | What it does |
|---|---|
| `lib/readLimited.ts` | Reads the body up to 32 KB, counted on real bytes, stoppable by the route's abort signal |
| `lib/recommendInput.ts` | Validates and cleans the body (skin type, concerns, flags, tier, summary cut to 500, zones); stable output |
| `lib/recommendWhy.ts` | Prompt builder (summary inside `<untrusted_summary>` tags), answer parser, sentence checks, template sentence |
| `lib/recommendService.ts` | The whole flow: validate, B3 choice, cache, kill switch and cap, providers in one 4.5 s deadline, template, one log line, cache store; `createRecommendDeps` for the route |
| `lib/llm/types.ts`, `config.ts`, `budget.ts`, `cache.ts`, `gemini.ts`, `groq.ts` | Provider interface and six error kinds; the only environment reader; daily cap and kill switch; HMAC-keyed sentence cache; the two `fetch` adapters |
| `lib/recommendClient.ts` | Browser `fetch` wrapper and `RecommendError`; imports no server module |
| `lib/recommendations.ts` (edited) | `outside_budget` on `RecommendedProduct`; `RecommendAnalysis` moved here; `EMPTY_STEP_NOTE` is "No safe product found for this step"; `outOfTierLabel` follows `outside_budget` |
| `app/api/recommend/route.ts` | Thin wrapper: `POST` only, clock read first, abort timer at 4500 ms, one module-level set of dependencies |
| `app/recommendations/page.tsx` (edited) | Uses `recommendClient`; `invalid_analysis` shows a retake-photo message with a link to `/upload` and no retry button; other errors keep the retry state |
| `app/_components/ProductCard.tsx` | Unchanged: it already passes the product object to `outOfTierLabel`, which now reads `outside_budget` |
| `.env.example`, `.gitignore`, `README.md`, `SPEC.md` | Seven empty variable names; one-line `!.env.example` negation; README "AI providers" note; SPEC §11 `outside_budget` and one §15 row |

Removed: `lib/mockRecommend.ts`, `__tests__/mockRecommend.test.ts`.

## Tests

| File | Tests |
|---|---|
| `readLimited.test.ts` | 9 |
| `recommendInput.test.ts` | 13 |
| `recommendWhy.test.ts` | 20 |
| `llmConfigBudgetCache.test.ts` | 14 |
| `llmProviders.test.ts` | 13 |
| `recommendService.test.ts` | 25 |
| `recommendClient.test.ts` | 5 |
| `recommendSecurity.test.ts` | 9 |
| `recommendations.test.ts` (edited) | 12 (was 11: the single `outOfTierLabel` test became two) |

- This work's command (`node scripts/run-tests.mjs` on those nine files): 120 pass, 0 fail, 0 skipped. The `.env.example` and route assertions in `recommendSecurity.test.ts` ran, because both files now exist.
- `npm test`: 227 pass, 0 fail (232 before pass 2, minus the 6 mock tests, plus 1 new `outOfTierLabel` test).
- `npm run lint`: 0 errors, 12 warnings, all in files this work did not touch.
- `npm run build`: clean; `/api/recommend` is listed as a dynamic route.
- Red run (plan Step 4): done in pass 1 before the implementation; its failing output was not kept in a file the second pass could read, so it is not reproduced here.
- Behaviour only the removed mock test covered: none found. Its checks (3 to 6 products, one sunscreen, tier rules, ingredient names in `why`) belong to B3 (`recommend.test.ts`) and to the sentence checks in `recommendWhy.test.ts`; its "entry plus non-empty `why`" check is covered by `recommendService.test.ts`.

## Client bundle check (T8)

Run after `npm run build`, over `.next/static`: no `GEMINI_API_KEY`, `GROQ_API_KEY`, `generativelanguage` or `api.groq.com`. The string `x-goog-api-key` does appear in one client chunk, but it comes from the MediaPipe Tasks Vision library (`node_modules/@mediapipe/tasks-vision/vision_bundle.js`, its own telemetry header), which the upload page already loaded before this work; it is not our code. The provider host and key names do appear in `.next/server`, as expected.

## Deviations

- `.gitignore` gained one line, `!.env.example`, because `.env*` ignored the new file and it must be committed (NFR2.5).
- `ProductCard.tsx` needed no edit; the label rule changed inside `outOfTierLabel`.
- Defaults in `.env.example` comments: token cap 600, daily cap 300 (as in `lib/llm/config.ts`); model defaults are left to the code.

## Still pending

The live check (one real call to each provider, to confirm model names, request fields, Groq's JSON-mode wording and temperature, and to record the reasoning-token count) needs the owner's keys under the new variable names in `.env.local`. It was not run.
