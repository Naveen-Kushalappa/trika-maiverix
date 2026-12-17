# Code Generation Plan — AM/PM routine (US-7)

## Summary

- Builds: a rules-based morning and night routine made from the recommended products, shown on the recommendations page
- Touches: new `lib/routine.ts` and `__tests__/routine.test.ts`; edit to `app/recommendations/page.tsx` (a routine section below the product steps); `SPEC.md` (§15 row only); no new dependency, no network call, no AI
- Tests: 6 `node:test` cases in 1 new file (one per requirement group, plus empty input), written first and seen failing before the module exists

Design inputs: `requirements.md` (FR1 to FR3, NFR1 to NFR3), the recommend response shape (`lib/recommendations.ts`), the ingredient names lookup (`lib/ingredientMap.ts`), and the existing page.

## Assumptions

- **Test order.** `lib/routine.ts` is a pure rules module that decides what is safe at which time of day, so its tests are written first and seen failing (the team's test-first cadence for rules code); the page section is checked after it is written, in a browser.
- **No data-model change.** The routine adds no field to the recommend response, the catalogue or SPEC §8; it only reads `step`, `key_ingredients` and `all_ingredients` of a product.
- **No AI.** Which active goes in the morning or at night is decided by fixed rules, so the routine needs no key and costs nothing.
- **Stretch rule.** The project rule "never start stretch work (US-7) before US-1 to US-6 pass" is overridden by the owner's explicit request in chat.

## Steps

- [x] Step 1: Project structure and reading. Confirm `lib/routine.ts` does not exist; read the client-component and `'use client'` notes in `node_modules/next/dist/docs/` for the page edit; re-read `app/recommendations/page.tsx` and `lib/recommendations.ts` as the patterns to follow.
- [x] Step 2: Test runner readiness. Record and run `node scripts/run-tests.mjs __tests__/routine.test.ts`; it must start (failing is expected before Step 4).
- [x] Step 3: Write `__tests__/routine.test.ts` first (plain `test()` calls, `node:assert/strict`, relative imports with `.ts`): sunscreen is morning only while cleanser and moisturiser are in both lists (FR1.1, FR1.2, FR1.5); retinol goes to night only and adds the sunscreen note (FR1.3, FR2.1); vitamin C goes to morning only and niacinamide to both (FR1.4); a retinoid and an exfoliating acid at night add the different-nights note (FR2.2); no sunscreen adds the add-one note and the last note is always there (FR2.3, FR2.4); a routine built from real B3 picks uses only the given products, always has a morning sunscreen, and empty input gives empty lists (FR1.1).
- [x] Step 4: Run the Step 2 command and see the new tests fail (keep the failing output in `code-summary.md`).
- [x] Step 5: Implement `lib/routine.ts` (named exports `buildRoutine`, types `Routine`, `RoutineStep`, `RoutineProduct`; ingredient names matched through `toIngredientId`; no React or Next imports) until the tests pass.
- [x] Step 6: Add a `RoutineSection` to `app/recommendations/page.tsx` (FR3): a morning card and a night card under the product steps, shown only when the products have loaded and there is at least one; the notes list below; Tailwind v4 classes only with the brand teal; `data-testid` attributes on the section and each card.
- [ ] Step 7: Run `npm test && npm run lint && npm run build` (all existing tests stay green) and check the page by hand in a browser with a saved analysis: the cards appear, change with the budget choice, and are absent on an error.
- [ ] Step 8: Add the SPEC §15 row for this work; write `code-summary.md` and `traceability.json` (every FR and NFR ID of `requirements.md`, each pointing at one existing file).

## Coverage

The 80% line-coverage floor is waived by the team for this hackathon and the project has no coverage tool, so no figure is reported. The module has tests for each rule; the page is checked by hand because pages have no automated tests.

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
