# Unit Test Instructions: Product Recommendations (US-6)

Strategy: Minimal. One test per requirement the pure code owns, at least one happy path per module. The team ordering is test-after for these modules (they are not B2, B3 or B6).

## Framework and setup

- Node's built-in `node:test` and `node:assert/strict`; no new dependency.
- Plain `test()` calls, no `describe`; lib modules imported by relative path with the `.ts` extension; spec vocabularies looped `as const`.
- Pages and components have no automated tests (team rule). They are checked by lint, type check and build.

## Commands (run from the project root)

The `npm test` script fails on Node 26 (`bad option: --experimental-transform-types`), so the runner script is used:

- `node scripts/run-tests.mjs __tests__/recommendations.test.ts`
- `node scripts/run-tests.mjs __tests__/mockRecommend.test.ts`

Existing suite (must stay green, 56 tests before this work): `node scripts/run-tests.mjs`

## Tests

`__tests__/recommendations.test.ts` (imports `../lib/recommendations.ts`)

1. `BUDGET_OPTIONS` lists all, budget, mid, premium in that order, with the bands "under ₹500", "₹500–1,500", "above ₹1,500" (FR1.1)
2. `DEFAULT_BUDGET` is `all` (FR1.2)
3. `buildStepSections` groups products as cleanser, treatment, moisturiser, sunscreen with the labels Cleanser, Treatment, Moisturiser, Sunscreen (FR2.1)
4. `buildStepSections` shows at most 6 products in total when given more (FR2.2)
5. A step with no product comes back marked empty, and the empty note text is "No product in this budget" (FR4.1)
6. `outOfTierLabel` gives the real band for a product from another tier (for example "Mid range (₹500–1,500)") and nothing for the same tier or for `all` (FR4.3)
7. `formatPrice` gives ₹349 and ₹1,500 (FR3.1)
8. `needsDermatologistBanner` is true for `referral_flag`, true for a severe concern, false otherwise (FR6.1)

`__tests__/mockRecommend.test.ts` (imports `../lib/mockRecommend.ts` and reads `../data/catalogue.json`)

9. For every choice, every product equals its catalogue entry apart from the added `why`, and `why` is a non-empty string (FR5.3, US-6 AC3)
10. For every choice the response holds 3 to 6 products (FR2.2)
11. Every response contains exactly one sunscreen, and for budget and mid every product is from the chosen tier (FR4.2)
12. The premium response has no treatment, and its sunscreen is from the mid tier, the nearest tier (FR4.1, FR4.2)
13. `getRecommendations` resolves to an object with a `products` array for a sample analysis (FR5.3)

About 13 tests in total.

## Mocking and test data

- No mocks. `getRecommendations` is called directly; the analysis argument is a small literal object.
- Test data is the real `data/catalogue.json`; no fixtures are added.
- Do not write to `sessionStorage` or touch the DOM in tests.

## Coverage

The team waives the 80% line-coverage floor for this work; no coverage threshold is set or changed. Build and Test checks the full suite.
