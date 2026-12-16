# Code Generation Plan — u1-ingredient-vocabulary

## Summary

- Builds: the ingredient vocabulary part of `IngredientMap`: the 34 canonical IDs, `isIngredientId`, the name lookup `toIngredientId` with its synonym table, and the unreviewed marker
- Touches: `lib/ingredientMap.ts` (new) and `__tests__/ingredientMap.test.ts` (new); no existing file changes and no new dependency
- Tests: about 12 `node:test` cases (Standard strategy, 5 to 8 per component, three functions plus the marker), written first and seen failing before the code

Design inputs: `functional-spec.md`, `rules.md` (BR1.1 to BR4.1), `entities.md`, `contract-summary.md` (C1, C2), `security-design.md`, `requirements.md` (FR1, FR7, FR8, NFR1 to NFR5). The team's test-first rule for B2 and the Testing Contract's custom ordering apply: write the tests, run them and see them fail, then implement.

## Assumptions

- One extra export, `INGREDIENT_SYNONYMS` (a readonly list of name and ID pairs), beyond the contract's list. The review of the NFR design found that a `Map` built from literals silently overwrites a repeated name, so the "no duplicate names" test (BR2.6) needs the list the `Map` is built from. It is additive under the contract's ownership rules (step 3 adds it); the `Map` itself stays private.

## Steps

- [x] Step 1: Project structure. Confirm `lib/` and `__tests__/` exist and that `lib/ingredientMap.ts` and `__tests__/ingredientMap.test.ts` do not (brownfield: nothing is overwritten).
- [x] Step 2: Test runner readiness. The existing runner is `scripts/run-tests.mjs` (used by `npm test`). Record and run this unit-scoped command from the workspace root: `node scripts/run-tests.mjs __tests__/ingredientMap.test.ts`. It must start and report the new file (failing at this point is expected).
- [x] Step 3: Write the tests first in `__tests__/ingredientMap.test.ts` (plain `test()` calls, `node:assert/strict`, relative import `../lib/ingredientMap.ts`). Cases:
  - [x] FR1.1, BR1.1: `INGREDIENT_IDS` has exactly the 34 IDs, no duplicates
  - [x] FR1.2, NFR2.2, NFR5.1: the list is frozen; pushing to it throws in strict mode
  - [x] FR1.3, BR1.3: `isIngredientId` true for each of the 34, false for `aqua`, `""` and `Niacinamide` (wrong case)
  - [x] BR2.3: `toIngredientId(id) === id` for all 34 IDs
  - [x] FR7.2, BR2.1: case, spacing, punctuation and bracketed notes (`Salicylic Acid (BHA)`, `salicylic acid`, `SALICYLIC-ACID`, `BHA`)
  - [x] FR7.3, BR2.5: the requirement examples and every ingredient name in `data/catalogue.json` (`ceramide_np` gives `ceramides`; `niacinamide`, `glycerin`, `zinc_pca`, `hyaluronic_acid`, `salicylic_acid` resolve; `aqua`, `dimethicone`, `titanium_dioxide`, `zinc_oxide` stay non-canonical)
  - [x] FR7.4, BR2.5: the avoid-only names (`Coconut Oil`, `Mineral Oil`, `Petrolatum (full face)` to `heavy_occlusives`; `Fragrance/Parfum`, `Parfum`, `Essential Oils` to `fragrance`)
  - [x] FR7.5, BR2.4: unknown name gives a best guess (`Zinc Oxide (Mineral SPF)` gives `zinc_oxide`), which `isIngredientId` rejects
  - [x] NFR1.4, BR2.4: edge input never throws: `""`, whitespace, `---`, an all non-ASCII name (gives `""`), unbalanced brackets, `constructor`, `__proto__`, `toString`, a 10,000-character string; results contain only `a-z`, `0-9` and `_`
  - [x] BR2.6: `INGREDIENT_SYNONYMS` has no duplicate name, every name is already normalised, and every target is a canonical ID
  - [x] NFR2.1: calling `toIngredientId` twice gives the same result
  - [x] FR8.1, BR3.1: `INGREDIENT_MAP_REVIEWED` is `false` and `INGREDIENT_MAP_SOURCES` names `ingredient_guide.json`, `ingredients.json` and `SPEC` section 9
- [x] Step 4: Run the unit-scoped command and see the new tests fail (record the failing output in the code summary).
- [x] Step 5: Implement `lib/ingredientMap.ts` (named exports only, no default export, no imports, header comment saying the lists are unreviewed and naming the sources, comments cross-referencing the requirement IDs):
  - [x] `INGREDIENT_IDS` (readonly, frozen) and `IngredientId` (BR1.1, BR1.2, FR1.1, FR1.2)
  - [x] `isIngredientId` using a private `Set` (BR1.3)
  - [x] the normaliser: lower-case, every character outside `a-z` and `0-9` becomes a space, collapse and trim (BR2.1)
  - [x] bracket removal in a single linear pass that keeps the rest as text when a bracket is unbalanced (BR2.2, NFR1.4)
  - [x] `INGREDIENT_SYNONYMS` and the private `Map` built from it: the 34 IDs' own spaced forms, the requirement examples (FR7.3, FR7.4), the catalogue's names, and standard INCI and common names (BR2.3, BR2.5)
  - [x] `toIngredientId` with the lookup order whole name, then name without notes, then best guess, returning `""` for empty input (BR2.2, BR2.4)
  - [x] `INGREDIENT_MAP_REVIEWED` (false) and `INGREDIENT_MAP_SOURCES` (FR8.1, BR3.1)
- [x] Step 6: Run the unit-scoped command until every new test passes.
- [x] Step 7: Run `npm test && npm run lint && npm run build` and fix anything the new file causes; the existing 18 tests must stay green (NFR4.1).
- [ ] Step 8: Documentation and traceability: write `code-summary.md`, `source-manifest.json` and `traceability.json` (every FR1, FR7, FR8, `BRx.y` and `NFRx.y` ID of this Unit targets `lib/ingredientMap.ts` or `__tests__/ingredientMap.test.ts`).

No API, database, configuration or deployment steps apply: the Unit is a pure module.

## Coverage

The Testing Contract's 80% line-coverage scope floor is waived by the team for this hackathon (team practices, Testing Posture, Q8: no minimum, CI is the only gate). The project has no coverage tool configured, so no figure is reported; the tests exercise every exported function and every branch of the lookup order.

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
