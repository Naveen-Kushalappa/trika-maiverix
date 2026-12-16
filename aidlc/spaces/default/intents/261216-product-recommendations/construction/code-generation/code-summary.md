# Code Summary: Product Recommendations with Budget Selector (US-6)

## Files created

- `lib/recommendations.ts`: types, `DEFAULT_BUDGET`, `BUDGET_OPTIONS`, `STEP_LABELS`, `MAX_PRODUCTS` (6), `EMPTY_STEP_NOTE`, `formatPrice`, `buildStepSections`, `outOfTierLabel`, `needsDermatologistBanner`.
- `lib/mockRecommend.ts`: per-choice id table, one "why" sentence per product, `getRecommendations(analysis, choice)`. Reads the real catalogue entries unchanged.
- `app/_components/BudgetSelector.tsx`: radio group in a fieldset, options at least 44 px tall, focus ring, brand colours when selected.
- `app/_components/ProductCard.tsx`: name, brand, price, key ingredients, why text, out-of-tier band label.
- `app/recommendations/page.tsx`: client page with the selector, loading, error with "Try again", the dermatologist banner, step sections, and "No analysis found." with a "Start over" link.
- `__tests__/recommendations.test.ts` (8 tests) and `__tests__/mockRecommend.test.ts` (6 tests).

## Files modified

- `app/report/page.tsx`: one "See product recommendations" link to `/recommendations`.
- `SPEC.md`: one row in the section 15 AIDLC log, as the project rule asks.
- The plan file: steps ticked.

## Key decisions

- Mock responses: all = c003, t004, t001, m002, s001 (5); budget = c003, t004, m001, s001 (4); mid = c006, t001, m002, s004 (4); premium = c008, m008 and the Mid sunscreen s004 (3). Premium has no treatment, so the page shows "No product in this budget" for it, and its sunscreen is labelled "Mid range (₹500–1,500)".
- Replacing the mock with a real `POST /api/recommend` call changes only `getRecommendations`.
- A stale-response guard in the page ignores an answer that arrives after the choice changed.
- Labels: the "all" option reads "every price"; out-of-tier labels are "Budget (under ₹500)", "Mid range (₹500–1,500)", "Premium (above ₹1,500)".

## Test coverage

- 14 new tests (plan listed 13; one extra checks each "why" names only its product's own key ingredients). Full suite 104 of 104 pass with `node scripts/run-tests.mjs`; it was 90 before this work, because other work added tests since the earlier count.
- `npx eslint` on the new and changed files: clean. `npx tsc --noEmit`: clean. `npm run build`: succeeds; `/recommendations` is prerendered static.

## Tests written but not executed

- None. The page itself has no automated tests (team rule) and was not opened in a browser, so the selector, loading text and retry behaviour are checked only by lint, type check and build.

## Deviations from the plan

- One extra mock test (above). No other deviation.
- `npm test` still fails on Node 26 because of the flag in `package.json`, which was not edited.
