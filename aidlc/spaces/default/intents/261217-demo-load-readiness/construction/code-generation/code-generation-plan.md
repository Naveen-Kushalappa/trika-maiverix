# Code Generation Plan — Demo load readiness

## Summary

- Builds: more time for Gemini on the recommend route (Groq stays the backup), the browser-side analysis as the last backup when the photo analysis fails, explicit Vercel time limits, demo-sized daily caps, and a load test script for 50 concurrent users
- Touches: `lib/recommendService.ts` (limits), `lib/llm/config.ts` (default caps), `lib/analyzeOutcome.ts` (new fallback rule), `app/upload/page.tsx` (use the fallback), `app/api/analyze/route.ts` and `app/api/recommend/route.ts` (`maxDuration`), new `scripts/loadTestCore.mjs` and `scripts/load-test.mjs`, `.env.example`, `README.md`, `SPEC.md` (§15 row only); no new dependency
- Tests: about 14 `node:test` cases: the fallback rule and the script's statistics written first and seen failing, plus updates to the limit, cap and route checks; then a real load run against a local production build

Design inputs: `requirements.md` (FR1 to FR6, NFR1 to NFR4), the measurements in the requirements, `lib/recommendService.ts`, `lib/analyzeOutcome.ts`, `lib/browserAnalysis.ts`, `app/upload/page.tsx`, `lib/llm/config.ts`.

## Assumptions

- **Test order.** The fallback rule decides when the user gets a result instead of an error, and the script's statistics decide pass or fail of the demo gate, so both are written test-first and seen failing. The limit and cap changes are constants; their tests are the existing ones updated, run after the change.
- **No data-model change.** Nothing is added to the analysis contract, the catalogue or a route response.
- **The script is plain Node.** It uses `fetch`, `FormData` and `performance.now()` only; its pure parts live in `scripts/loadTestCore.mjs` so the tests can import them without a build step.
- **Real load run.** The run uses `next start` on a local production build with the owner's keys read from `.env.local` by Node's `--env-file` flag; no key is read or printed by this work.
- **Vercel limits.** `maxDuration` is the Next.js route segment config; its guide in `node_modules/next/dist/docs/` is read first.

## Steps

- [x] Step 1: Project structure and reading. Confirm the new file names do not exist; read the route segment config guide (`maxDuration`) in `node_modules/next/dist/docs/`; re-read `lib/recommendService.ts`, `lib/analyzeOutcome.ts`, `app/upload/page.tsx` and the existing limit, cap and route tests as the patterns to follow.
- [x] Step 2: Test runner readiness. Record and run `node scripts/run-tests.mjs __tests__/analyzeOutcome.test.ts __tests__/loadTest.test.ts __tests__/recommendService.test.ts __tests__/llmConfigBudgetCache.test.ts __tests__/recommendSecurity.test.ts`; it must start (the new cases fail at first).
- [x] Step 3: Write the tests first (plain `test()` calls, `node:assert/strict`, relative imports with `.ts` or `.mjs`): in `__tests__/analyzeOutcome.test.ts` the fallback rule (FR2.1, FR2.2, FR2.4): HTTP 503, 500, 429, a network failure, a timeout and an unreadable answer use the fallback, while HTTP 400, HTTP 413 and an unusable-photo 200 do not, and a usable 200 does not need it; new `__tests__/loadTest.test.ts` for `scripts/loadTestCore.mjs` (FR5.1 to FR5.3): the percentile and status counts from a fixed list of results, distinct recommend analyses for every user, and the pass or fail verdict for a 5xx, a slow 95th percentile and a clean run; in `__tests__/recommendService.test.ts` Gemini is given up to 3.8 s and an instant Gemini failure reaches Groq without waiting (FR1.1, FR1.4), Groq is not called when Gemini answers (FR1.2); in `__tests__/llmConfigBudgetCache.test.ts` the new default caps of 1,000 and 400 and that the environment variables still override them (FR4.1); in `__tests__/recommendSecurity.test.ts` both routes export `maxDuration` of 30 and 10 and the new script holds no key name (FR3.1, FR5.4, NFR4).
- [x] Step 4: Run the Step 2 command and see the new cases fail (keep the failing output in `code-summary.md`).
- [x] Step 5: Implement: Gemini `maxMs` 3800 in `lib/recommendService.ts` (FR1.1); default caps 1,000 and 400 in `lib/llm/config.ts` (FR4.1); `shouldUseBrowserFallback` in `lib/analyzeOutcome.ts` (FR2.1, FR2.2, FR2.4); `export const maxDuration` in both routes (FR3.1); `scripts/loadTestCore.mjs` and `scripts/load-test.mjs` (FR5.1 to FR5.4). Run the Step 2 command until it passes.
- [x] Step 6: Edit `app/upload/page.tsx` (FR2.1, FR2.3, FR2.5): after a failed analysis, when `shouldUseBrowserFallback` says so and the browser analysis converts, store the converted analysis and the browser analysis, clear the consent and go to the report; otherwise show the current retry message. Tailwind and structure unchanged.
- [x] Step 7: Update `.env.example`, `README.md` (limits, caps, per-instance counters, the load test, the demo checklist) and `SPEC.md` (§15 row only) (FR6.1).
- [x] Step 8: Run `npm test && npm run lint && npm run build` and `npx tsc --noEmit`; all existing tests stay green. Grep `.next/static` for `GEMINI_API_KEY`, `GROQ_API_KEY`, `generativelanguage` and `api.groq.com`: none (NFR4).
- [x] Step 9: Load run (FR5.5): build once, start `next start` on a spare port with `--env-file=.env.local`, run `node scripts/load-test.mjs http://localhost:<port> --route both --users 50`, and record the numbers; then repeat the recommend route with `LLM_DISABLED=1` to show the degraded path answers 200 for all 50. Stop the server.
- [x] Step 10: Write `code-summary.md` and `traceability.json` (every FR and NFR ID of `requirements.md`, each pointing at one existing file).

## Amendment steps (owner's decision after the first load run, message 7ee209d7)

- [x] Step 11: Recommend window (FR1.1, FR1.5, FR5.6): in `lib/recommendService.ts` set `DEADLINE_MS` to 6500 and the Gemini `maxMs` to 5800 (Groq keeps `maxMs` 1500 and `minLeftMs` 500); the route's `maxDuration` stays 10 s; the load script's recommend target becomes 6500 ms. Update the tests and the README and SPEC row that name 4.5 s or 3.8 s.
- [x] Step 12: Photo analysis retry (FR2.6): in `lib/analyzeService.ts` after Gemini failed and Groq failed, one more Gemini attempt when at least 6 s of the 18 s deadline remain; at most three provider calls; each counts against the cap; an unusable-photo answer is never retried. Tests first with the fake providers and the fake clock (success on the retry, no retry under 6 s left, no retry after an unusable answer, the cap is counted for each call, the whole route still ends within 18 s).

## Coverage

The 80% line-coverage floor is waived by the team for this hackathon and the project has no coverage tool, so no figure is reported. Every new rule has a test; the upload page and the script's network part are checked by running them.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "ordering": "For the pure rules modules (B2, B3, B6) we write the `node:test` cases first, run them and see them fail, then implement the module until they pass; for every other module we implement it first, then write and run its tests before opening the PR.",
  "scope": "express",
  "test_strategy": "minimal",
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
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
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
  "input_sha256": "sha256:177dbe5b8a5f9632104bc96a101c661dc9cbb9a56923b0f35ea3cfa0c7e90c10",
  "contract_sha256": "sha256:770fc2a6bd2086bebf9e71e0cc71ead74d511cdf547e1b9c56a0e07360a315b1"
}
```
