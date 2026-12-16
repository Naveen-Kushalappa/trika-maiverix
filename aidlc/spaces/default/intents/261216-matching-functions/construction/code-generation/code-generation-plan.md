# Code Generation Plan — Matching functions (B3)

## Summary

- Builds: the product-matching functions `candidates`, `score` and `pickByStep` (SPEC §10 steps 3 to 5), with a minimal local analysis input type
- Touches: `lib/recommend.ts` (new) and `__tests__/recommend.test.ts` (new); no existing file changes and no new dependency
- Tests: about 14 `node:test` cases (Minimal strategy: one per requirement, plus T4 checks on the real catalogue), written first and seen failing before the code

Inputs: `requirements.md` (FR1 to FR4, NFR1 to NFR5) and the merged B2 module `lib/ingredientMap.ts` (`lookFor`, `avoid`, `toIngredientId`, `isIngredientId`, `SensitivityFlag`) and `lib/catalogue.ts` (`CatalogueProduct`, `PRODUCT_STEPS`, `PriceTier`, `SkinType`, `ConcernType`, `CONCERN_TYPES`). The team's test-first rule for B3 and the Testing Contract's custom ordering apply: write the tests, run them, see them fail, then implement.

## Assumptions

- **Signature of `pickByStep`:** `pickByStep(candidates, analysis, options?)` with `options.budgetTier?: PriceTier`, as FR3.1 says. For FR3.5 (relax the budget tier when a step is empty) the caller passes candidates that passed the safety rules but are **not** filtered by tier, that is `candidates(analysis, catalogue)` with no tier, and `pickByStep` applies the tier itself. A caller that passes already tier-filtered candidates gets no relaxing. This is written in the function's comment.
- **Result shape:** each picked product is a new object `{ ...product, outside_budget: boolean }` (answer Q4); input products are never changed.
- **Module name:** `lib/recommend.ts`, because B4's `/api/recommend` is its caller. B2's functions stay in `lib/ingredientMap.ts`.

## Steps

- [x] Step 1: Project structure. Confirm `lib/ingredientMap.ts` and `lib/catalogue.ts` exist and that `lib/recommend.ts` and `__tests__/recommend.test.ts` do not (brownfield: nothing is overwritten).
- [x] Step 2: Test runner readiness. The existing runner is `scripts/run-tests.mjs`. Record and run `node scripts/run-tests.mjs __tests__/recommend.test.ts` from the workspace root; it must start and report the new file (failing at this point is expected).
- [x] Step 3: Write the tests first in `__tests__/recommend.test.ts` (plain `test()` calls, `node:assert/strict`, relative imports with `.ts`, small inline fixture catalogue plus the real `data/catalogue.json` read inside the test). Cases:
  - [x] FR1.1, FR1.2: `candidates` keeps catalogue order and drops a product whose `skin_types` lack the user's skin type; an empty catalogue gives `[]`
  - [x] FR1.3: a product with an ingredient name that resolves to an avoided ID is dropped, including a non-canonical spelling such as `Salicylic Acid (BHA)` against a dryness analysis (names go through `toIngredientId`)
  - [x] FR1.4 (R-01): with a `redness` flag, a product with `fragrance_free: false` is dropped even when no ingredient name says fragrance; with no flag it is kept
  - [x] FR1.5: a budget tier keeps only that tier; no tier keeps all
  - [x] FR2.1: `score` adds 3 times the severity weight per matching concern (mild 1, moderate 2, severe 3)
  - [x] FR2.2, FR2.3: `score` adds 1 per key ingredient on the look-for list (counted once), counts a repeated concern once at the higher severity, ignores an unknown concern, and returns a whole number of 0 or more
  - [x] FR3.1, FR3.2: one pick each for cleanser, moisturiser and sunscreen, in `PRODUCT_STEPS` order, highest score first; a score tie goes to the cheaper product, then the smaller `id`
  - [x] FR3.3: a second treatment is added only for two or more concerns when the second-best treatment targets a concern the top one does not; otherwise one treatment
  - [x] FR3.4, FR3.5, FR3.6: sunscreen is always present when a safe one exists; a step empty in the requested tier is picked from another tier with `outside_budget: true`; safety rules are never relaxed (a step stays empty when only unsafe products remain); `outside_budget` is false in tier and when no tier is requested
  - [x] FR4.1, FR4.2, NFR1, NFR2: the exports exist, inputs (analysis, catalogue, products) are not changed, and an empty concern list, unknown values and a missing tier never throw
  - [x] T4 on the real catalogue (SPEC §13): for several analyses (for example acne with oily skin, redness with a sensitivity flag, dryness, a severe multi-concern case, and each budget tier) no picked product has an avoided ingredient, sunscreen is present, and a requested tier is respected unless `outside_budget` says otherwise
- [x] Step 4: Run the unit-scoped command and see the new tests fail (record the failing output in the code summary).
- [x] Step 5: Implement `lib/recommend.ts` (named exports only, no default export, imports only from `./catalogue.ts` and `./ingredientMap.ts`, no I/O, comments cross-referencing the requirement IDs):
  - [x] the local `AnalysisInput` type (SPEC §8: `skin_type`, `concerns` with `type` and `severity`, `sensitivity_flags`), `Severity`, `PickedProduct` (FR4.1)
  - [x] a private severity-weight table typed `Record<Severity, number>` and a private safe-input helper that drops unknown concerns and keeps the higher severity of a repeated concern (FR2.3)
  - [x] `candidates(analysis, catalogue, budgetTier?)` (FR1.1 to FR1.5)
  - [x] `score(product, analysis)` (FR2.1 to FR2.3)
  - [x] `pickByStep(candidates, analysis, options?)` with one private compare function (score, then price, then id), the treatment rule and the budget relaxing (FR3.1 to FR3.6)
- [x] Step 6: Run the unit-scoped command until every new test passes.
- [x] Step 7: Run `npm test && npm run lint && npm run build`; all existing tests must stay green (NFR4).
- [ ] Step 8: Documentation and traceability: write `code-summary.md` and `traceability.json` (every FR and NFR ID targets `lib/recommend.ts` or `__tests__/recommend.test.ts`).

No API, database, configuration or deployment steps apply: the module is pure.

## Coverage

Express scope adds no coverage floor, and the team waived the 80% floor for this hackathon; the project has no coverage tool, so no figure is reported.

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
