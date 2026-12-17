# Code Generation Plan — B4 recommend route and AI provider layer

## Summary

- Builds: `POST /api/recommend` and the server-only provider layer (Gemini first, Groq second, template sentences last), with input cleaning, sentence checks, an in-memory cache, a daily cap and a kill switch; then switches the recommendations page from the mock to the real route
- Touches: new files in `lib/` (`lib/llm/` plus six modules), `app/api/recommend/route.ts`, `.env.example`; edits to `app/recommendations/page.tsx`, `app/_components/ProductCard.tsx`, `lib/recommendations.ts`, `README.md` and `SPEC.md`; removes `lib/mockRecommend.ts` and its test; no new dependency
- Tests: about 70 `node:test` cases in 8 new test files plus edits to one existing file, written first for the pure logic and seen failing before the code

Design inputs: `requirements.md` (FR1 to FR9, NFR1 to NFR8, and the amendments A1 to A4 in the security documents), the NFR Requirements and NFR Design documents, the merged B3 (`lib/recommend.ts`) and B6 (`lib/explanationGuard.ts`) code, and the carried review points (R-01 to R-11 of NFR Design).

## Assumptions

- **Test order.** The team's rule is test-first for the pure rules modules; this work's requirement NFR6.1 asks for test-first on all the pure logic, so every module in `lib/` below is test-first. The route wrapper, `.env.example` and the page and README edits are checked after they are written.
- **No SDK and no new dependency.** The two providers are called with plain `fetch`; hashing uses Node's built-in `crypto`.
- **Edits to files that were already in the project.** `README.md` and `SPEC.md` get small edits the requirements call for (the environment note and pre-demo check in FR5.5 and NFR5.7; the `outside_budget` line in SPEC §11 and the §15 row in FR9.1). `lib/mockRecommend.ts` is removed (FR8.4). No other existing file changes beyond those named in the steps.
- **`.env.local` is not touched.** The owner renames the two key variables there.
- **Token cap.** The default stays 600 (answer Q1 of NFR Requirements); `LLM_MAX_OUTPUT_TOKENS` can change it (allowed range 200 to 1200, otherwise the default).

## Steps

- [x] Step 1: Project structure. Confirm the new file names do not exist, that `lib/recommend.ts`, `lib/explanationGuard.ts`, `lib/catalogue.ts`, `lib/recommendations.ts`, `app/recommendations/page.tsx` and `app/_components/ProductCard.tsx` are as scanned, and read the route-handler guide in `node_modules/next/dist/docs/` before Step 8 (NFR8.2).
- [x] Step 2: Test runner readiness. Record and run `node scripts/run-tests.mjs __tests__/readLimited.test.ts __tests__/recommendInput.test.ts __tests__/recommendWhy.test.ts __tests__/llmConfigBudgetCache.test.ts __tests__/llmProviders.test.ts __tests__/recommendService.test.ts __tests__/recommendClient.test.ts __tests__/recommendSecurity.test.ts`; it must start (failing is expected at first).
- [x] Step 3: Write the tests first (plain `test()` calls, `node:assert/strict`, relative imports with `.ts`, fake providers, a fake `fetch` and a fake clock; no key or network needed):
  - [x] `__tests__/readLimited.test.ts` (FR2.1, NFR3.6): a body under the limit, over it, exactly at it, with no `Content-Length`, with a `Content-Length` that lies, and an empty body; reading stops at the limit
  - [x] `__tests__/recommendInput.test.ts` (FR2.x, FR1.1): valid analysis with and without tier; `skin_type` null, missing or unknown refused; empty concerns valid; non-array concerns refused; unknown concern and severity ignored; at most 9 concerns; flags absent or unknown; tier `all` means none and a bad tier refused; summary type, 500-character cut and `null`; zones limited to the seven codes and at most 7; unknown fields dropped; the cleaned analysis is stable (concerns sorted) so equal inputs give equal text
  - [x] `__tests__/recommendWhy.test.ts` (FR4.x, NFR3.7, NFR4.1): the prompt contains exactly the allowed fields and the summary inside `<untrusted_summary>` tags and the word JSON; parsing a good answer, bad JSON, an object without `why`, extra ids, missing ids; sentence checks: over 300 characters, three sentence endings, `0.3% retinol` counted as one ending, the B6 guard failure, another product's full name rejected, the product's own name and brand allowed even when another product shares the name, whole-word claim check (`treats` rejected, `treatment` passes, `cure` and the noun forms rejected); the template sentence for every catalogue product against every concern and for no concern passes the guard and the safety checks
  - [x] `__tests__/llmConfigBudgetCache.test.ts` (FR5.3, FR6.x, NFR5.4 to NFR5.6, NFR5.8, NFR5.11, NFR5.12): config reads keys, models and defaults, rejects bad `LLM_MAX_OUTPUT_TOKENS` and `LLM_DAILY_CALL_CAP`, a missing key switches the provider off; the budget counts, resets at the UTC day change with a fake clock, honours the kill switch; the cache hits, expires after 10 minutes, drops the oldest at 101 entries, stores only sentences by product id, uses an HMAC key that differs for different tiers and analyses and never contains the analysis text
  - [x] `__tests__/llmProviders.test.ts` (FR5.1, FR5.4, NFR2.4, NFR5.2, NFR5.3, NFR4.6): the request each adapter sends to a fake `fetch`: URL, headers (Gemini key in `x-goog-api-key`, Groq key in `Authorization`, neither key in the URL), JSON mode fields, token cap, lowest reasoning setting, low temperature; reading a good answer; non-200 status, network failure, empty and blocked answers, bad JSON; a cut-off answer (Gemini `MAX_TOKENS`, Groq `length`) is `truncated`; the error text of a failing fake never contains the key
  - [x] `__tests__/recommendService.test.ts` (FR1.x, FR3.x, FR4.x, FR5.2, FR6.x, FR7.x, NFR1.x, NFR3.5, NFR3.8, NFR4.x, NFR5.1, NFR5.10 to NFR5.12): status and error shapes; products and their order match B3 and never depend on the provider; `outside_budget` present; Gemini success; Gemini failure then Groq; both fail gives template with 200; the call count never exceeds one per provider; a half-valid answer uses valid sentences and template for the rest and is not cached; a complete AI answer is cached, a mixed or template answer is not; the cache is checked before the kill switch and cap; kill switch and cap use the template and make no call; a hit under the switch and cap is still served; hanging fake providers with a fake clock return within the deadline and Groq is skipped under 500 ms left; the deadline counts from the handler start; the log lines are exactly the allowed fields and values for each case, including the 500 path and `truncated`, and no log line or response contains a key, an IP header value or the analysis text; an exception inside gives 500 `internal_error`
  - [x] `__tests__/recommendClient.test.ts` (FR8.1, FR8.2): posts the right body and leaves out the tier for `all`; a 200 returns the products; a 400 `invalid_analysis` becomes a `RecommendError` with that code and status; a 500 and a network failure become errors without a code
  - [x] `__tests__/recommendSecurity.test.ts` (NFR2.2, NFR2.4, NFR2.5, NFR3.3, NFR8.1): every `'use client'` file's import graph (relative and `@/` imports, re-exports and dynamic imports followed) never reaches `lib/llm/`, `lib/recommendService.ts`, `lib/recommendWhy.ts`, `lib/recommendInput.ts`, `lib/readLimited.ts` or `app/api/`; no `NEXT_PUBLIC_` name for a key anywhere in the code; `.env.example` holds the seven names with empty values; the new `lib/` modules import no `node:fs`, `node:child_process` or database module and no React or Next.js module
  - [x] edit `__tests__/recommendations.test.ts` (FR8.3, NFR4.5): the empty-step note reads "No safe product found for this step" and `outOfTierLabel` follows the `outside_budget` flag; delete `__tests__/mockRecommend.test.ts` with the mock (FR8.4)
- [x] Step 4: Run the Step 2 command and see the new tests fail (record the failing output in the code summary).
- [x] Step 5: Implement the provider layer in `lib/llm/` (named exports, no React or Next imports): `types.ts` (provider interface, result and the six fixed error kinds), `config.ts` (the only reader of the keys; defaults and validation), `budget.ts`, `cache.ts` (HMAC key, bounds, sentences only), `gemini.ts` and `groq.ts` (plain `fetch`, the request fields of the scalability and security designs, finish-reason handling).
- [x] Step 6: Implement the logic modules in `lib/`: `readLimited.ts`, `recommendInput.ts`, `recommendWhy.ts` (prompt, parser, sentence checks, template), `recommendService.ts` (the flow in the logical-components design: validate, B3 choice, cache, kill switch and cap, providers within one deadline, template, log, cache store), and `recommendClient.ts` (browser `fetch` wrapper and `RecommendError`, importing no server module).
- [x] Step 7: Edit `lib/recommendations.ts`: the new empty-step note, `outOfTierLabel` driven by `outside_budget`, `RecommendedProduct` gaining `outside_budget`, and `RecommendAnalysis` moved here from the mock.
- [x] Step 8: Write `app/api/recommend/route.ts` as a thin wrapper (only `POST`; read the body with `readLimited`; call the service with the real environment, `fetch` and clock; return the `Response`), after reading the Next.js 16 route-handler guide; write `.env.example` with the seven names and empty values.
- [x] Step 9: Edit the page: `app/recommendations/page.tsx` uses `recommendClient`, shows the retake-photo message with a link to `/upload` and no retry for `invalid_analysis`, keeps the existing retry state for other errors; `app/_components/ProductCard.tsx` uses the new label rule. Follow the project's Tailwind and brand rules. Remove `lib/mockRecommend.ts` and `__tests__/mockRecommend.test.ts`.
- [x] Step 10: Run the Step 2 command until every new test passes.
- [x] Step 11: Run `npm test && npm run lint && npm run build`; all existing tests stay green (NFR7.1). Check by hand that the built client bundle holds no key name (T8).
- [x] Step 12: Documentation and traceability: README environment note (the variable names, the pre-demo check of the Google spend cap and prepaid balance, and that host logs may record IPs); SPEC §11 `outside_budget` line and the §15 row; `code-summary.md`, `traceability.json`.

## Live check (after the code is done, once the keys exist)

One real call to each provider to confirm the model names, the request fields, Groq's JSON-mode wording and the temperature, and to record the reasoning-token count. This needs the owner's keys in `.env.local` under the new names; it is run only with the owner's go-ahead and writes nothing to the repository.

## Coverage

The 80% line-coverage scope floor is waived by the team for this hackathon and the project has no coverage tool, so no figure is reported. The tests exercise every module, every failure kind and every rule in the designs.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "ordering": "For the pure rules modules (B2, B3, B6) we write the `node:test` cases first, run them and see them fail, then implement the module until they pass; for every other module we implement it first, then write and run its tests before opening the PR.",
  "scope": "security-patch",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: custom\n- **Methodology evidence**: The team chose a mixed cadence (Q7 B): test-first for the pure, deterministic rules code in `lib/` that picks products and maps ingredients (PLAN tasks B2, B3, B6), whose \"Done when\" columns are already written as test outcomes, and test-after for everything else, which matches how the camera-capture feature was built.\n- **Ordering**: For the pure rules modules (B2, B3, B6) we write the `node:test` cases first, run them and see them fail, then implement the module until they pass; for every other module we implement it first, then write and run its tests before opening the PR.\n- Pure logic gets a `node:test` file in `__tests__/`, one file per `lib/` module (README Project rules).\n- Tooling: Node's built-in `node:test` and `node:assert/strict`, run by `node --experimental-transform-types --test '__tests__/**/*.test.ts'` (needs Node 22 or newer). No test framework or mocking library; SPEC §15 records \"zero new dependencies\" for tests.\n- Test conventions: plain `test()` calls with no `describe`; lib modules imported by relative path with the `.ts` extension; spec vocabularies looped `as const` so a missing spec code fails a test; globals mocked on `globalThis` and restored in `finally`.\n- Pages, route handlers and browser-only modules (`faceCheck`, `resizeImage`) have no automated tests. Photo-quality cases (T3) and the rest of the SPEC §13 plan (T1, T2, T6, T7, T8) are run by hand on Thursday; T4 and T5 are automated in `npm test`.\n- Before every PR, `npm test && npm run lint && npm run build` must pass locally.\n- CI: a minimal GitHub Actions workflow runs `npm test`, `npm run lint` and `npm run build` on every PR, and a failing run blocks the merge. (Q8) **To do:** the workflow file (`.github/workflows/`) does not exist yet.\n- Coverage: no minimum. The team waives the framework's 80% line-coverage floor for this hackathon; CI is the only gate added. (Q8)"
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Include a targeted regression for the bug or vulnerability.",
      "Keep the existing test suite green."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "custom",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Custom ordering - For the pure rules modules (B2, B3, B6) we write the `node:test` cases first, run them and see them fail, then implement the module until they pass; for every other module we implement it first, then write and run its tests before opening the PR.",
      "Implementation and tests - preserve that exact ordering; do not convert it to layer-local TDD.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:bb6f3d7a4fba80bf8c955935b020431a4a98deb7ef015712974c155bae44061c",
  "contract_sha256": "sha256:6f3020f3905b030414dd2080be387595659bb1a8f7ed02887dff7b5e67bedee3"
}
```
