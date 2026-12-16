# Unit Test Instructions: Recommendations Page Redesign (US-6)

Strategy: Minimal. The team ordering is test-after for this work (it is not B2, B3 or B6).

## Framework and setup

- Node's built-in `node:test` and `node:assert/strict`; no new dependency.
- Plain `test()` calls, no `describe`; lib modules imported by relative path with the `.ts` extension.
- Components are not rendered in tests. Like `layout.test.ts`, the markup tests read the source files.

## Commands

`npm test` fails on Node 26 (`bad option: --experimental-transform-types`), so the runner script is used:

- `node scripts/run-tests.mjs __tests__/recommendations.test.ts __tests__/recommendationsPage.test.ts`

## Tests

Added to `__tests__/recommendations.test.ts`:

1. `productImageSrc` returns a path inside the app unchanged (FR1.2)
2. `productImageSrc` returns null for a missing or empty value, `https://` and `http://` addresses, `//host/x.png`, `/\host/x.png`, a `data:` value and a path without a leading slash (FR1.3, NFR2)
3. `buildStepSections` numbers the steps 1 to 4, also when a step is empty (FR2.2)

In the new `__tests__/recommendationsPage.test.ts`:

4. The page, `ProductCard`, `BudgetSelector` and `ProductImage` contain no `zinc`, `red`, `gray`, `black` or `white` colour class, no hex colour and no inline `style` (FR3.1)
5. `ProductImage` has a drawing for every value of `PRODUCT_STEPS`, hides it from screen readers, and falls back through `onError` (FR1.1, FR1.3, FR1.4)

## Mocking and test data

- No mocks, no DOM, no new fixtures.

## Coverage

The team waives the line-coverage floor; no threshold is set or changed. Layout, contrast, keyboard use and dark mode (FR2.1, FR2.4, NFR1) are checked in the browser during Build and Test.
