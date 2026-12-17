# Code generation plan — Browser-only mode

> **Written after development.** The code in this plan was built earlier as a plain commit (`ad4bc71`, "feat(us-4): skip the vision model when the report source is browser", PR #19) before this intent had a plan. This plan describes what that commit contains and what was checked against it afterwards. It was not written first.

Scope express, Test Strategy Minimal, stage-level Code Generation with no Units. Input: `inception/requirements-analysis/requirements.md`.

## Files

| File | Change | Requirements |
|---|---|---|
| `lib/browserAnalysis.ts` (new, 82 lines) | `browserToAnalysis()` converts the browser result to the SPEC §8 shape; `chooseAnalysisPath()` picks `browser` or `ai` | FR1.3, FR2.1–FR2.5, NFR2 |
| `app/upload/page.tsx` | reads the flag, asks `chooseAnalysisPath()` and, on the `browser` path, stores `df_analysis` and `df_skin_analysis`, clears consent and goes to the report with no request to `/api/analyze`; otherwise the unchanged AI path | FR1.1, FR1.2, FR3.2 |
| `__tests__/browserAnalysis.test.ts` (new, 46 lines) | 5 tests | FR1.3, FR2.1–FR2.6, NFR3 |
| `README.md`, `SPEC.md` §15 | the flag note and one row | FR4.1 |

## Steps (as built)

1. Add `lib/browserAnalysis.ts` with the §8 zone codes copied in (the server module `lib/recommendInput.ts` is not imported, NFR2).
2. `browserToAnalysis`: reject an unknown skin type (FR2.1); map acne, pores, dark spots and redness to `acne`, `enlarged_pores`, `dark_spots` and `redness`, dropping unknown zones and duplicates (FR2.2); `sensitivity_flags` is `["redness"]` or `["none"]` (FR2.3); `referral_flag` true only for severe acne (FR2.4); `confidence` low, medium or high, else low; `summary` null (FR2.5).
3. `chooseAnalysisPath(source, skin)`: `browser` only when the source is `browser` and the result converts; every other case is `ai` (FR1.1–FR1.3).
4. Wire the upload page to it, keeping the AI path (retake and retry handling) unchanged (FR1.2).
5. Tests: clean result, mapped concerns and dropped zones, severe acne and bad input, the browser path, every other case stays AI; the converted analysis is checked against the recommend input validation (FR2.6, NFR3).
6. Document the flag in the README AI note and add the SPEC §15 row (FR4.1); SPEC §8 untouched.

## Checks run afterwards

`npm test`, `npm run lint`, `npm run build` and `npx tsc --noEmit` on today's code (see Build and Test).

## Not covered

The upload page has no automated test (team practice for pages). The browser path was not click-tested end to end in this session.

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
