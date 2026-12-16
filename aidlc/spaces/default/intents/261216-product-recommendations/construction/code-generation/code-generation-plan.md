# Code Generation Plan: Product Recommendations with Budget Selector (US-6)

## Summary

- Builds: a `/recommendations` page with a budget selector (All, Budget, Mid, Premium) and product cards grouped by step, running on a mock `/api/recommend` response
- Touches: new `lib/recommendations.ts`, `lib/mockRecommend.ts`, two components in `app/_components/`, `app/recommendations/page.tsx`; one link added in `app/report/page.tsx`; one line in SPEC.md section 15
- Tests: 2 new `node:test` files, about 13 tests, covering the pure logic and the mock; the page itself has no automated tests (team rule), so it is checked by lint, type check and build

## Inputs

- Requirements: `aidlc/spaces/default/intents/261216-product-recommendations/inception/requirements-analysis/requirements.md` (FR1 to FR6, NFR1 to NFR6)
- Code knowledge base: `aidlc/spaces/default/codekb/trika-maiverix/`
- Answers: Q1 page only against a mock; Q2 "No product in this budget" note, sunscreen falls back to the nearest tier
- This is zero-Unit work (express scope): one implementation pass, application code at the project root.

## Design decisions

- The pure view logic lives in `lib/recommendations.ts` (no React or Next.js imports, named exports only). The page and components only render what it returns.
- `lib/mockRecommend.ts` holds `getRecommendations(analysis, choice)`, which returns `{ products: [{ ...catalogueProduct, why }] }` (SPEC section 11 shape). Replacing it with a `POST /api/recommend` call is the only change needed later (FR5.3).
- The mock reads products from `data/catalogue.json` by id, so each product is the real catalogue entry unchanged (US-6 AC3). A fixed table says which ids each budget choice returns, and a fixed sentence per id is the "why" text; each sentence names only ingredients that are in that product's `key_ingredients`.
- The mock deliberately leaves two gaps so the Q2 behaviour shows in the running page: no Premium treatment (the Treatment step shows "No product in this budget") and no Premium sunscreen (the response carries the Mid sunscreen, labelled "Mid range (₹500–1,500)").
- Page state: `choice` (default `'all'`), `status` (`loading`, `ready`, `error`), `products`, and a retry counter. The analysis is read from `sessionStorage` key `df_analysis` after mount, like the report page.
- Layout reuses `CARD_MAIN_CLASS` and `CARD_CLASS` from `lib/site.ts` (the layout tests pin them); styling is Tailwind only with `dark:` variants and the `bg-brand` / `text-brand-foreground` pair for the selected option.
- Interactive elements carry `data-testid` attributes.

## Steps

- [x] Step 1: Read the Next.js 16 guide for client pages and `sessionStorage` use in `node_modules/next/dist/docs/` (project rule), and confirm the unit test command in `unit-test-instructions.md` runs on the existing suite. Implements: NFR5.
- [x] Step 2: Create `lib/recommendations.ts` with the types `BudgetChoice` and `RecommendedProduct`, the constants `DEFAULT_BUDGET` and `BUDGET_OPTIONS` (value, label, band text), `STEP_LABELS`, `MAX_PRODUCTS = 6`, and the functions `formatPrice`, `buildStepSections`, `outOfTierLabel` and `needsDermatologistBanner`. Implements: FR1.1, FR1.2, FR2.1, FR2.2, FR3.1, FR4.1, FR4.3, FR6.1.
- [x] Step 3: Create `lib/mockRecommend.ts` with the per-choice id table, the per-id "why" sentences and `getRecommendations`, reading products from `data/catalogue.json`. Implements: FR4.2, FR5.3, FR2.2, NFR6.
- [x] Step 4: Create `app/_components/BudgetSelector.tsx`: a labelled radio group (four options, keyboard operable, visible focus, at least 44 px tall, selected option in brand colours). Implements: FR1.1, FR1.2, FR1.3, NFR2, NFR3.
- [x] Step 5: Create `app/_components/ProductCard.tsx`: name, brand, price, key ingredients, why text and the out-of-tier band label. Implements: FR3.1, FR4.3, NFR2.
- [x] Step 6: Create `app/recommendations/page.tsx` (client page): read the analysis, show "No analysis found." with a "Start over" link when missing, show the dermatologist banner when needed, show the selector, fetch through `getRecommendations`, show "Finding products for you…" while pending and an error message with a "Try again" button on failure, render each step section with its cards or the "No product in this budget" note. Implements: FR1.3, FR2.1, FR2.2, FR4.1, FR4.2, FR5.1, FR5.4, FR6.1, NFR1, NFR2, NFR4, NFR6.
- [x] Step 7: In `app/report/page.tsx` add a "See product recommendations" link to `/recommendations` below the report card content. No other change to that file. Implements: FR5.2.
- [x] Step 8: Write `__tests__/recommendations.test.ts` (tests 1 to 8 in `unit-test-instructions.md`) and `__tests__/mockRecommend.test.ts` (tests 9 to 13), then run both and the full suite. Test-after, as the team practice says for modules other than B2, B3 and B6. Implements: NFR5, and the checks for FR1.1, FR1.2, FR2.1, FR2.2, FR3.1, FR4.1 to FR4.3, FR5.3, FR6.1.
- [x] Step 9: Run lint on the changed files, `npx tsc --noEmit` and `npm run build`; fix anything this work caused. Implements: NFR1, NFR2, NFR5.
- [x] Step 10: Add one line to SPEC.md section 15 (AIDLC log): what the AI produced, what the team decided (page only on a mock, Q2 fallback) and why. SPEC.md is the team's file; this one line is required by the project rule, and nothing else in it changes.

## Files

| Action | Path |
|--------|------|
| Create | `lib/recommendations.ts` |
| Create | `lib/mockRecommend.ts` |
| Create | `app/_components/BudgetSelector.tsx` |
| Create | `app/_components/ProductCard.tsx` |
| Create | `app/recommendations/page.tsx` |
| Create | `__tests__/recommendations.test.ts` |
| Create | `__tests__/mockRecommend.test.ts` |
| Modify | `app/report/page.tsx` (one link) |
| Modify | `SPEC.md` (one line in section 15) |

## Not touched

`data/catalogue.json`, `lib/catalogue.ts`, `lib/ingredientMap.ts`, `lib/explanationGuard.ts`, `lib/site.ts`, `package.json`, `app/api/`, the SPEC section 8 contract.

## Traceability

| Requirement | Plan steps |
|-------------|-----------|
| FR1.1, FR1.2 | 2, 4 |
| FR1.3 | 4, 6 |
| FR2.1, FR2.2 | 2, 3, 6 |
| FR3.1 | 2, 5 |
| FR4.1 | 2, 6 |
| FR4.2 | 3, 6 |
| FR4.3 | 2, 5 |
| FR5.1, FR5.4 | 6 |
| FR5.2 | 7 |
| FR5.3 | 3 |
| FR6.1 | 2, 6 |
| NFR1 | 6, 9 |
| NFR2, NFR3 | 4, 5, 6 |
| NFR4 | 6 |
| NFR5 | 1, 8, 9 |
| NFR6 | 3, 6 |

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
