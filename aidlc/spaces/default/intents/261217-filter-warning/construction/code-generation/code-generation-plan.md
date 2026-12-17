# Code Generation Plan: filter warning

## Summary

- Builds: a warning on the upload page for a photo with a filter, with a button that carries on to the full report
- Touches: `lib/contract.ts`, `lib/analyzePrompt.ts`, `lib/analyzeOutcome.ts`, `lib/qualityMessages.ts`, `app/upload/page.tsx`, their tests, and SPEC.md (US-3 and section 15)
- Tests: about 5 new or changed unit tests in 4 existing test files, plus a browser check of the upload page

## What changes for the person

| Photo | Today | After |
|---|---|---|
| Filter, face can be read | Asked for a new photo | Warning on the upload page, then the full report |
| Filter hides the face | Asked for a new photo | The same |
| No filter | Report opens | The same |

## Who depends on the changed code

- `validateAnalysis` in `lib/contract.ts` runs on the server (`lib/analyzeService.ts`) and in the browser (`lib/analyzeOutcome.ts`). The report and recommendations pages do not read `photo_quality`, and `lib/recommendInput.ts` drops it, so product picks do not change.
- `decideAnalyzeOutcome` is used only by `app/upload/page.tsx`.
- Impact: medium. Undo by reverting the commit; no stored data changes shape.

## Steps

- [x] Step 1: Run the test command in `unit-test-instructions.md` before any change and confirm it passes. (NFR5)
- [x] Step 2: `lib/contract.ts`: let a usable result carry `reason: null` or `filter_detected`. Keep `filter_detected` and go on clearing the other four reasons. Update the type and the comments. No new field or value. (FR1.2, FR1.3, NFR1)
- [x] Step 3: `lib/analyzePrompt.ts`: ask for a full analysis with `usable` true and `filter_detected` when a filter or heavy editing is seen and the face can still be read. Use `face_not_visible` with `usable` false when the filter hides the face. Say that a photo that only looks polished is not a filtered one. Keep the JSON schema as it is, and make one AI call as today. (FR1.1, FR1.3, NFR4)
- [x] Step 4: `lib/qualityMessages.ts`: add the fixed warning text from FR2.2. Keep the existing `filter_detected` retake message for a filtered photo the AI still cannot use. (FR2.2, FR1.3)
- [x] Step 5: `lib/analyzeOutcome.ts`: add `warning` to the `report` decision: the warning text for `filter_detected`, otherwise null. (FR2.1, FR2.5)
- [x] Step 6: Update and add the tests listed in `unit-test-instructions.md`, then run the test command until it passes. (NFR5)
- [x] Step 7: `app/upload/page.tsx`: read the matching guide in `node_modules/next/dist/docs/` first. Save the result as today. When the decision has a warning, stay on the page and show it in the existing amber box with a "Continue to report" button (`data-testid="btn-continue-report"`, at least 44 px high) that opens `/report`. Turn off "Analyse my skin" while the warning shows, so the same photo is not sent twice. Choosing another photo removes the warning. With no warning, open `/report` straight away. No new colours, no analytics, and the photo stays in memory only. (FR2.1 to FR2.5, NFR2, NFR3, NFR4)
- [x] Step 8: `SPEC.md`: add AC3 to US-3 for the warning, and one row to the section 15 log. Do not edit section 8. (FR3.1, NFR1)
- [x] Step 9: Run the whole test suite with `node scripts/run-tests.mjs`, then `npm run lint` and `npm run build`. (NFR5)

No database, migration, configuration or deployment change is needed.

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
