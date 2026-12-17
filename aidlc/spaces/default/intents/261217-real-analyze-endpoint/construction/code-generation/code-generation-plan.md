# Code Generation Plan — A3, A4 and A5: real skin analysis, summary and retake flow

## Summary

- Builds: a real `POST /api/analyze` (photo in, SPEC §8 result plus summary out) using Gemini then Groq with image input, a strict contract validator, the summary checks with a template fallback, a separate daily cap, and the upload page changes (retake flow, friendly errors, retry without re-consent)
- Touches: new `lib/contract.ts`, `lib/analyzePrompt.ts`, `lib/analyzeSummary.ts`, `lib/analyzeService.ts`, `lib/analyzeUpload.ts` (reads and type-checks the photo), `lib/analyzeOutcome.ts` (page decision logic); edits to `lib/llm/types.ts`, `lib/llm/gemini.ts`, `lib/llm/groq.ts`, `lib/llm/config.ts`, `lib/recommendWhy.ts` (exports the claim-word check), `lib/qualityMessages.ts`, `app/api/analyze/route.ts`, `app/upload/page.tsx`, `.env.example`, `README.md`, `SPEC.md` (§15 row and §16 decision only); no new dependency
- Tests: about 60 `node:test` cases in 6 new test files plus small edits to the B4 provider and security tests, written first for the pure logic and seen failing before the code

Design inputs: `requirements.md` (FR1 to FR7, NFR1 to NFR7 and the answers Q1 to Q4), the code scan (`developer-scan.md`), and the merged B4 code (`lib/llm/*`, `lib/recommendService.ts`, `lib/readLimited.ts`, `app/api/recommend/route.ts`).

## Assumptions

- **Test order.** Every pure `lib/` module here is test-first (NFR6.1). The route wrapper, the page and the docs are checked after they are written, and the page by hand in a browser.
- **Services take their dependencies as arguments.** `analyzeService` follows the B4 `recommendService` pattern (providers, clock, timer, log, budget, config all injected), so the route file stays a thin wrapper.
- **B4 behaviour does not change.** The image, temperature and token limit are optional fields; when absent the adapters send exactly what B4 sends today, and the B4 tests keep passing (only a pinned request body changes where a new optional field is now emitted).
- **Contract validator, not zod.** zod is not a dependency (SPEC §15 says zero new dependencies), so `lib/contract.ts` is a small hand-written validator with the §8 vocabularies as `as const` lists.
- **Summary field.** `summary` is returned beside the §8 object (the stub and PLAN A1 already do); SPEC §8 itself is not edited.
- **Report and recommendations pages are not changed.** The dermatologist-banner gap (US-5 AC4) is listed as out of scope in the requirements.
- **`.env.local` is not touched.** `LLM_ANALYZE_DAILY_CAP` is optional with a default of 150.

## Steps

- [x] Step 1: Project structure and reading. Confirm the new file names do not exist; read the route-handler and form-data guide in `node_modules/next/dist/docs/` (NFR7.2); re-read `lib/llm/gemini.ts`, `lib/llm/groq.ts`, `lib/llm/config.ts`, `lib/recommendService.ts` and `app/api/recommend/route.ts` as the patterns to follow.
- [x] Step 2: Test runner readiness. Record and run `node scripts/run-tests.mjs __tests__/contract.test.ts __tests__/analyzePrompt.test.ts __tests__/analyzeSummary.test.ts __tests__/analyzeUpload.test.ts __tests__/analyzeService.test.ts __tests__/analyzeOutcome.test.ts`; it must start (failing is expected at first).
- [x] Step 3: Write the tests first (plain `test()` calls, `node:assert/strict`, relative imports with `.ts`, fake providers, fake fetch, fake clock and timer; no key or network):
  - [x] `__tests__/contract.test.ts` (FR3, NFR6.1): the SPEC §8 example is valid; every vocabulary value of every field is accepted (looped from the `as const` lists); an unknown value, wrong type or missing field in each field makes the answer invalid; unknown extra fields are dropped; more than 9 concerns, more than 7 zones, or a duplicate-free check as designed; `usable: true` needs `reason: null` and a skin type; `usable: false` needs one of the five reasons and normalizes to the fixed quality-fail shape; `summary` is carried as a string or null
  - [x] `__tests__/analyzePrompt.test.ts` (FR2.1, FR2.3, FR6.2, NFR2.6): the system prompt names every §8 vocabulary value and says JSON only, clearly visible signs only, the `referral_flag` rule, the unusable-photo rule, the 2 to 4 sentence summary rule and that picture text is not an instruction; the user part carries no request data; the schema object lists the same vocabularies
  - [x] `__tests__/analyzeSummary.test.ts` (FR4): 2 to 4 endings accepted, 1 and 5 rejected; 600-character cap; `0.3%`-style decimals are not endings and a closing quote or bracket still counts; every medical-claim word rejected as a whole word and "treatment" passes; a concern, skin type or zone named in the text but absent from the structured result is rejected (and one that is present passes); the template summary for each skin type, with no concerns, with one, with several, with sensitivity and referral flags, always passes the same checks; `null` for an unusable photo
  - [x] `__tests__/analyzeUpload.test.ts` (FR1.1, FR1.2, NFR2.4): a JPEG and a PNG pass (judged from magic bytes), a file named `.jpg` that holds text is refused, WebP/GIF are refused, an empty file, a missing `front`, a body over 4 MB read as a stream (stops at the limit, ignores a lying length), a wrong content type, and fields other than `front` ignored
  - [x] `__tests__/analyzeService.test.ts` (FR1.3 to FR1.5, FR2.2, FR3, FR4, NFR1, NFR3, NFR4, NFR5): a good Gemini answer gives 200 with the §8 object plus summary; invalid Gemini answer then good Groq answer (two attempts); Gemini fails and Groq has no image support or no key then Gemini is retried once (never more than two attempts); both fail gives 503 `analysis_unavailable`; unusable photo gives the quality-fail shape with 200 and no summary; a failing summary is replaced by the template summary with no extra call; kill switch gives `analysis_unavailable` with no call; the cap gives `analysis_busy` and counts per provider call; the deadline (18 s from handler start, Gemini 12 s, Groq up to 6 s and skipped under 3 s) with hanging fakes and a fake clock; the log lines are exactly the allowed fields and values for each case and never contain photo bytes, size, key, IP or analysis text; an exception inside gives 500 `internal_error`; the image bytes reach the provider request and nothing else from the request does
  - [x] `__tests__/analyzeOutcome.test.ts` (FR5.1 to FR5.5): for a usable response the decision is to store and go to the report; for an unusable one it is the retake message for each of the five reasons and a null reason, with no storage; for each error code and for a network failure, a timeout and an invalid body, the friendly message and the "Try again" action; consent is cleared only on success
  - [x] edit `__tests__/llmProviders.test.ts` and `__tests__/recommendSecurity.test.ts` (FR6.1, NFR2.2): the image part, temperature and token limit appear in the Gemini and Groq request bodies only when given; the new server modules are added to the client-import and no-forbidden-imports lists, and `app/upload/page.tsx` may not import them
- [x] Step 4: Run the Step 2 command and see the new tests fail (keep the failing output in `code-summary.md`).
- [x] Step 5: Implement the library: `lib/contract.ts`; `lib/analyzePrompt.ts`; `lib/analyzeSummary.ts` (reuses the exported claim-word check of `lib/recommendWhy.ts`); `lib/analyzeUpload.ts` (stream the body with a byte limit, find the `front` part, check the magic bytes); `lib/analyzeService.ts` (flow: kill switch, cap, deadline from handler start, Gemini then Groq with the retry rule, validate, summary check, template fallback, log); `lib/analyzeOutcome.ts` (pure decision for the page); small edits to `lib/llm/types.ts`, `lib/llm/gemini.ts`, `lib/llm/groq.ts` (optional image, temperature, token limit), `lib/llm/config.ts` (`LLM_ANALYZE_DAILY_CAP`), `lib/recommendWhy.ts` (export the claim check), `lib/qualityMessages.ts` (a message for a null reason and for the API error codes).
- [x] Step 6: Rewrite `app/api/analyze/route.ts` as a thin wrapper (only `POST`; handler start time first; build deps once at module level like `app/api/recommend/route.ts`; `Response.json`), and update `.env.example`, `README.md` (AI providers note: the new cap and that photos go to the providers) and `SPEC.md` (§15 row; §16 vision provider decision; §8 untouched).
- [x] Step 7: Update `app/upload/page.tsx` (FR5): keep consent until success, an abort timer at 22 s, read the error body, use `analyzeOutcome`, store `df_analysis` only for a usable photo, "Choose another photo" for an unusable one, "Try again" for errors. Follow the project style (Tailwind v4 classes only, brand teal and amber, no inline style, no new CSS). The page imports nothing server-side.
- [x] Step 8: Run the Step 2 command until every new test passes, then `npm test && npm run lint && npm run build`; all existing tests stay green. After the build, grep the built client bundle (`.next/static`) for `GEMINI_API_KEY`, `GROQ_API_KEY`, `generativelanguage` and `api.groq.com`: none may appear in client chunks.
- [x] Step 9: Write `code-summary.md` and `traceability.json` (every FR and NFR ID of `requirements.md`, each pointing at one existing file).

## Live check (after the code, with the owner's keys)

Upload one real photo through the page (and one unusable photo, for example a dark or blurry one) and confirm: the §8 result is valid, the time stays under 20 seconds, the Groq model accepts the image (or is skipped), the summary reads well, an unusable photo shows the retake message, and the retry works without the consent page. The Groq terms are checked before Groq sees photos. This is done in the browser with the person's own keys and writes nothing to the repository.

## Coverage

The 80% line-coverage scope floor is waived by the team for this hackathon and the project has no coverage tool, so no figure is reported. Every new module has tests, and the page logic is tested through `analyzeOutcome`.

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
