# Code Generation Plan: Recommendations Page Redesign (US-6)

## Summary

- Builds: the redesigned `/recommendations` page: numbered routine steps, wide product rows with a picture (a drawing per product type, or a real photo when one is set), teal and amber colours
- Touches: `app/recommendations/page.tsx`, `ProductCard`, `BudgetSelector`, a new `ProductImage` component, `lib/recommendations.ts`; wording in `SPEC.md`, `README.md` and the project rules
- Tests: 5 new `node:test` tests for the photo-or-drawing rule, step numbers, colours and drawings; the 119 existing tests stay green

## Inputs

- Requirements: `aidlc/spaces/default/intents/261216-recommendations-redesign/inception/requirements-analysis/requirements.md` (FR1 to FR5, NFR1 to NFR3)
- Code knowledge base: `aidlc/spaces/default/codekb/trika-maiverix/`
- This is zero-Unit work (express scope): one implementation pass, application code at the project root.

## Design decisions

- **Photo or drawing.** `productImageSrc(product)` in `lib/recommendations.ts` returns `image_url` only when it is a path inside the app (starts with one `/`, not `//` or `/\`), otherwise `null`. This matters because `next/image` throws on an unconfigured remote host, which would take the whole page down. `next.config.ts` stays unchanged, so no remote host is ever allowed (NFR2).
- **ProductImage.** A client component: `next/image` when there is a path, and the drawing when there is none or when `onError` fires. It is keyed by path, so one failed photo does not affect the next product.
- **Drawings.** Four inline SVGs, one per step, in an exhaustive `Record<ProductStep, ReactNode>`: pump bottle (cleanser), dropper bottle (treatment), jar (moisturiser), tube with a sun (sunscreen). Brand colour tokens through `currentColor` and Tailwind classes, so they follow dark mode. `aria-hidden`, no text, no logo. Inline SVG is the pattern `StepIcon` already uses.
- **Step numbers.** `StepSection` gets a `number` (1 to 4), from its place in `PRODUCT_STEPS`. It is a view value, not a stored field.
- **Layout.** The page uses `CARD_MAIN_CLASS` (the shared page width) without `CARD_CLASS`, which is the narrow column other pages and `layout.test.ts` depend on. `lib/site.ts` does not change.
- **Contrast.** Amber `accent` text on its tint is about 3:1, below AA. The dermatologist banner and error text therefore use `foreground` text with an amber tint, border and icon.

## Steps

- [x] Step 1: Read `node_modules/next/dist/docs/app/api-reference/components/image.md` and `app/getting-started/images.md` (project rule). Run the existing suite with `node scripts/run-tests.mjs` as the baseline (119 pass). Implements: NFR3.
- [x] Step 2: In `lib/recommendations.ts` add `number` to `StepSection`, filled in by `buildStepSections`, and add `productImageSrc`. Nothing else in the file changes. Implements: FR1.2, FR1.3, FR2.2, NFR2.
- [x] Step 3: Create `app/_components/ProductImage.tsx` as described above. A real photo gets the alt text "brand name"; the drawing is hidden from screen readers. Implements: FR1.1, FR1.2, FR1.3, FR1.4.
- [x] Step 4: Rewrite the markup of `app/_components/ProductCard.tsx`: a picture panel and a details panel side by side from `sm:`, a smaller picture beside the name below it; name, brand, price, price-band label, ingredient chips, and the "why" text under the label "Why this suits you". Keep the existing `data-testid` values. Implements: FR2.1, FR2.3, FR3.1, FR4.1, NFR1.
- [x] Step 5: Restyle `app/_components/BudgetSelector.tsx`: two by two, four in one line from `sm:`, brand tokens only. The radio group, keyboard behaviour, focus outline and 44 px height stay. Implements: FR2.4, FR3.1, FR4.1, NFR1.
- [x] Step 6: Rebuild the markup of `app/recommendations/page.tsx`: "Back to your report" link, heading with a one-line introduction, banner, selector, then an ordered list of numbered steps. All states and effects stay as they are. Implements: FR2.1, FR2.2, FR2.5, FR3.1, FR4.1, NFR1.
- [x] Step 7: Write the tests in `unit-test-instructions.md` and run them, then the full suite. Test-after, as the team practice says for modules other than B2, B3 and B6. Implements: NFR3.
- [x] Step 8: Run `npm run lint`, `npx tsc --noEmit` and `npm run build`; fix anything this work caused. Implements: NFR3.
- [x] Step 9: Update `SPEC.md`: US-6 AC5 adds the picture; section 9 says `image_url` is optional, holds a path inside the app, and what shows without it; section 15 gets one line after the C3, C4 line. Implements: FR5.1.
- [x] Step 10: Correct the colour wording in `README.md` (Project rules, Tailwind config bullet) and in `aidlc/spaces/default/memory/project.md` (Code Style): teal brand with an amber accent for warnings, from the official brand guide. The rule against adding other accent colours stays. Implements: FR3.2.

## Files

| Action | Path |
|--------|------|
| Create | `app/_components/ProductImage.tsx` |
| Modify | `app/_components/ProductCard.tsx` |
| Modify | `app/_components/BudgetSelector.tsx` |
| Modify | `app/recommendations/page.tsx` |
| Modify | `lib/recommendations.ts` |
| Modify | `__tests__/recommendations.test.ts` |
| Create | `__tests__/recommendationsPage.test.ts` |
| Modify | `SPEC.md` (US-6 AC5, section 9, one line in section 15), asked for in the request |
| Modify | `README.md`, `aidlc/spaces/default/memory/project.md` (colour wording), asked for in Q3 |

## Not touched

`data/catalogue.json`, `lib/catalogue.ts`, `lib/mockRecommend.ts`, `lib/recommend.ts`, `lib/site.ts`, `app/globals.css`, `next.config.ts`, `package.json`, `app/report/page.tsx`, the SPEC section 8 contract.

## Traceability

| Requirement | Plan steps |
|-------------|-----------|
| FR1.1, FR1.4 | 3 |
| FR1.2, FR1.3 | 2, 3 |
| FR2.1 | 4, 6 |
| FR2.2 | 2, 6 |
| FR2.3 | 4 |
| FR2.4 | 5 |
| FR2.5 | 6 |
| FR3.1 | 4, 5, 6 |
| FR3.2 | 10 |
| FR4.1 | 4, 5, 6 |
| FR5.1 | 9 |
| NFR1 | 4, 5, 6 |
| NFR2 | 2 |
| NFR3 | 1, 7, 8 |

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
