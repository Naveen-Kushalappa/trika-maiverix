# Code Generation Plan: About Us Content

## Summary

- Builds: the new About Us text: your intro and five sections, word for word
- Touches: `lib/pages.ts`, `__tests__/pages.test.ts`, one line in `SPEC.md` section 15
- Tests: 1 existing `node:test` test replaced by 2 for the new text; the rest of the suite stays green

## Inputs

- Requirements: `aidlc/spaces/default/intents/261217-about-us-content/inception/requirements-analysis/requirements.md` (FR1, FR2, NFR1, NFR2)
- Code knowledge base: `aidlc/spaces/default/codekb/trika-maiverix/`
- This is zero-Unit work (express scope): one implementation pass, application code at the project root.

## Design decisions

- **Data only.** Only the `about` entry of `PAGES` changes. `ContentPage` already shows an intro and one paragraph per `body` string, so the three points are three strings.
- **Maker sentence.** "DailyFace is developed by Trika Technologies." is written as plain text. `COPYRIGHT_OWNER` ("DailyFace by Trika Technologies") does not fit that sentence and does not change, because the footer uses it. Its import in `lib/pages.ts` goes away if nothing else there uses it.

## Steps

- [x] Step 1: Run the full suite with `node scripts/run-tests.mjs` as the baseline and confirm the command in `unit-test-instructions.md` runs. Implements: NFR2.
- [x] Step 2: In `lib/pages.ts` replace `PAGES.about.intro` and `PAGES.about.sections` with the supplied copy, keep `title: 'About Us'`, and remove the `COPYRIGHT_OWNER` import if it is unused. Implements: FR1.1, FR1.2, FR1.3, FR1.4, FR1.5, NFR1.
- [x] Step 3: In `__tests__/pages.test.ts` replace the "About Us names the maker and invents no contact details" test with the two tests in `unit-test-instructions.md`, and run them. Implements: FR2.1.
- [x] Step 4: Run the full suite, `npm run lint`, `npx tsc --noEmit` and `npm run build`; fix anything this work caused. Implements: NFR2.
- [x] Step 5: Add one line to the `SPEC.md` section 15 table, after the last Code line (team rule: one line per change). Implements: the SPEC constraint in the requirements.

## Files

| Action | Path |
|--------|------|
| Modify | `lib/pages.ts` |
| Modify | `__tests__/pages.test.ts` |
| Modify | `SPEC.md` (one line in section 15), required by the team rules |

## Not touched

`app/_components/ContentPage.tsx`, `app/about/page.tsx`, `app/privacy/page.tsx`, `lib/site.ts`, `lib/consent.ts`, and the other four entries of `PAGES`.

## Traceability

| Requirement | Plan steps |
|-------------|-----------|
| FR1.1, FR1.2, FR1.3, FR1.4, FR1.5 | 2 |
| FR2.1 | 3 |
| NFR1 | 2 |
| NFR2 | 1, 4 |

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
