# Code Generation Plan — Product links (where to buy)

## Summary

- Builds: a "Where to buy" link on every product card that opens a Google search built from the product's brand and name
- Touches: new `lib/productLinks.ts` and `__tests__/productLinks.test.ts`; edit to `app/_components/ProductCard.tsx`; `SPEC.md` (§15 row only); no new dependency, no server change
- Tests: about 6 `node:test` cases in one new file, written after the helper (the team's test-after cadence for modules that are not the B2, B3 and B6 rules code)

Design inputs: `requirements.md` (FR1, NFR1 to NFR3), `app/_components/ProductCard.tsx`, `lib/recommendations.ts`.

## Assumptions

- **Test order.** `lib/productLinks.ts` is not rules code that decides what is safe to recommend, so it is implemented first and its tests are written and run straight after, following the team's test-after cadence for such modules.
- **No data-model change.** The link is built in the browser from `brand` and `name`, which the card already has; the recommend response and SPEC §8 are unchanged.
- **Query building.** The query is built with `URLSearchParams`, which encodes `&`, `+`, `%`, `#` and non-ASCII letters, and turns spaces into `+`.

## Steps

- [x] Step 1: Project structure and reading. Confirm `lib/productLinks.ts` does not exist; read the link and client-component notes in `node_modules/next/dist/docs/` for the card edit; re-read `app/_components/ProductCard.tsx` as the pattern to follow.
- [x] Step 2: Test runner readiness. Record and run `node scripts/run-tests.mjs __tests__/productLinks.test.ts`; it must start (it fails before Step 3 because the module does not exist).
- [x] Step 3: Implement `lib/productLinks.ts` (named export `whereToBuyUrl(product)` taking `{ brand, name }`; a `SEARCH_SUFFIX` constant `buy`; no React or Next imports) per FR1.2 and FR1.5.
- [x] Step 4: Write `__tests__/productLinks.test.ts` (plain `test()` calls, `node:assert/strict`, relative import with `.ts`): the exact URL for a plain product; names with `&`, `+`, `%`, `#`, quotes and non-ASCII letters are encoded so the query reads back the same; repeated and surrounding whitespace is collapsed; the URL starts with `https://www.google.com/search?q=` and has exactly one parameter; the same product always gives the same URL; a full catalogue product object adds nothing else to the URL (no id, tier, ingredients or other field) (FR1.2, FR1.5, NFR1). Run the Step 2 command until it passes.
- [x] Step 5: Edit `app/_components/ProductCard.tsx` (FR1.1, FR1.3, FR1.4, NFR2): a "Where to buy" link under the price and name block, `target="_blank"`, `rel="noopener noreferrer"`, an `aria-label` of "Where to buy <name> (opens a new tab)", `min-h-11`, brand teal text, `data-testid="product-link-<id>"`, and a small arrow icon marked `aria-hidden`. Tailwind classes only.
- [x] Step 6: Run `npm test && npm run lint && npm run build` and `npx tsc --noEmit`; all existing tests stay green. Grep `.next/static` for `GEMINI_API_KEY`, `GROQ_API_KEY`, `generativelanguage` and `api.groq.com`: none. Check by hand in a browser: the link shows on each card, has the right `href`, opens a new tab.
- [ ] Step 7: Add the SPEC §15 row; write `code-summary.md` and `traceability.json` (every FR and NFR ID of `requirements.md`, each pointing at one existing file).

## Coverage

The 80% line-coverage floor is waived by the team for this hackathon and the project has no coverage tool, so no figure is reported. The helper has tests; the card has none (team practice for components) and is checked by hand.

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
