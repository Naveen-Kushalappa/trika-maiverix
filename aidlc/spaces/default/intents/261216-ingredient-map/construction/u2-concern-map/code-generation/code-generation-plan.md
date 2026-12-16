# Code Generation Plan — u2-concern-map

## Summary

- Builds: the concern look-for and avoid part of `IngredientMap`: the exhaustive `LOOK_FOR` and `AVOID` tables for the nine concerns, `SensitivityFlag`, `lookFor()` and `avoid()`
- Touches: `lib/ingredientMap.ts` (adds to u1's file, plus one import from `lib/catalogue.ts`) and `__tests__/ingredientMap.test.ts` (adds cases); no new dependency
- Tests: about 10 new `node:test` cases (Standard strategy, two functions plus the tables), written first and seen failing before the code

Design inputs: `functional-spec.md`, `rules.md` (BR1.1 to BR6.2), `entities.md` (the table contents), `contract-summary.md` (C3, C4), `security-design.md`, `requirements.md` (FR2 to FR6, NFR1 to NFR5), and u1's merged `lib/ingredientMap.ts`. The team's test-first rule for B2 applies.

## Assumptions

None: the only new exports are the ones contract C3 lists (`SensitivityFlag`, `LOOK_FOR`, `AVOID`, `lookFor`, `avoid`).

## Steps

- [x] Step 1: Project structure. Confirm `lib/ingredientMap.ts` (u1) and `lib/catalogue.ts` exist and that none of the u2 names exist yet.
- [x] Step 2: Test runner readiness. Record and run `node scripts/run-tests.mjs __tests__/ingredientMap.test.ts` from the workspace root; the existing u1 tests must still pass.
- [x] Step 3: Write the u2 tests first, appended to `__tests__/ingredientMap.test.ts` (plain `test()` calls, relative import with `.ts`). Cases:
  - [x] FR2.1, FR2.2, BR1.1, BR1.2: `LOOK_FOR` and `AVOID` have exactly the nine `CONCERN_TYPES` keys (looped, so a missing concern fails)
  - [x] FR3.1, FR4.1, BR2.1, BR3.1: every row equals the table in `entities.md` (look-for and avoid, all nine concerns)
  - [x] FR3.2, BR2.2: no look-for list holds `adapalene` or `hydroquinone`
  - [x] FR4.2, BR3.2: every ID in both tables passes `isIngredientId`; the vague SPEC section 9 entries resolve (acne avoids `heavy_occlusives`; redness avoids `glycolic_acid`, `lactic_acid`, `retinol`, `retinal`)
  - [x] NFR2.3: both tables and every row are frozen (pushing to a row, replacing a row, in a module so strict mode applies)
  - [x] FR5.1 to FR5.3, BR4.1: `lookFor` worked examples (`['acne']`, `['acne','redness']`, `['acne','dryness']`, `['redness','dark_spots']`, `[]`)
  - [x] BR4.2: `lookFor` and `avoid` never share an ID, for every single concern and every pair of concerns
  - [x] FR6.1 to FR6.3, BR5.1, BR5.2: `avoid` union and the fragrance rule (`([], ['irritation'])`, `(['dark_circles'], ['none'])`, `(['acne'], [])`, flag `redness`, flag `none`)
  - [x] BR6.1, NFR2.1, NFR2.2: results sorted, de-duplicated, fresh (editing a result leaves the next call unchanged), duplicate inputs change nothing, same result twice
  - [x] BR6.2, NFR1.3, NFR1.4: unknown and odd input never throws: unknown names, `constructor`, `__proto__`, `toString`, `undefined`, `null`, a string, a number, and an array holding `null`, a number and an unknown name; non-arrays give the empty-list result
- [x] Step 4: Run the unit-scoped command and see the new tests fail (record the failing output in the code summary).
- [x] Step 5: Implement in `lib/ingredientMap.ts` (named exports only; update the header comment, which currently says "no imports", to say the only import is `./catalogue.ts`):
  - [x] `import { CONCERN_TYPES, type ConcernType } from './catalogue.ts';` (BR1.1)
  - [x] `SensitivityFlag` type (`'redness' | 'irritation' | 'none'`)
  - [x] `LOOK_FOR` and `AVOID`, typed `Readonly<Record<ConcernType, readonly IngredientId[]>>`, each row frozen and each table frozen, contents exactly as `entities.md` (BR1.2, BR2.1, BR3.1, NFR2.3)
  - [x] private known-concern `Set` and known-flag `Set`, one private argument-cleaning helper taking `unknown` (non-array gives `[]`; non-string and unknown values dropped) and one named code-unit comparator (BR6.1, BR6.2, NFR1.3, NFR1.4, NFR2.2)
  - [x] `lookFor(concerns: readonly ConcernType[]): IngredientId[]` (BR4.1)
  - [x] `avoid(concerns: readonly ConcernType[], sensitivityFlags: readonly SensitivityFlag[]): IngredientId[]` (BR5.1, BR5.2)
- [x] Step 6: Run the unit-scoped command until every u1 and u2 test passes.
- [x] Step 7: Run `npm test && npm run lint && npm run build`; all existing tests must stay green (NFR4.1).
- [ ] Step 8: Documentation and traceability: write `code-summary.md`, `source-manifest.json` and `traceability.json` (every FR, `BRx.y` and `NFRx.y` ID of this Unit targets `lib/ingredientMap.ts` or `__tests__/ingredientMap.test.ts`).

No API, database, configuration or deployment steps apply: the Unit is a pure module.

## Coverage

The Testing Contract's 80% line-coverage scope floor is waived by the team for this hackathon (team practices, Testing Posture, Q8), and the project has no coverage tool, so no figure is reported. The tests exercise both functions, both tables and every skip path.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "ordering": "For the pure rules modules (B2, B3, B6) we write the `node:test` cases first, run them and see them fail, then implement the module until they pass; for every other module we implement it first, then write and run its tests before opening the PR.",
  "scope": "mvp",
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
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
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
  "input_sha256": "sha256:853defb457672d774fdbf495c5457c41dc19a3059c391b801871a22cc4ef661f",
  "contract_sha256": "sha256:fe084b0cf5597f8b5e0cba0cc01a774d2995ed5fe57ea5be4cf733c661886905"
}
```
