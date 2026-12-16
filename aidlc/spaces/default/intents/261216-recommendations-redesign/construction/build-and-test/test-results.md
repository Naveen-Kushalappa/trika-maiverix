# Test Results: Recommendations Page Redesign

Run on 2026-12-16, Node v26.13.1.

## Commands

| Command | Exit | Result |
|---|---|---|
| `node scripts/run-tests.mjs __tests__/recommendations.test.ts __tests__/recommendationsPage.test.ts` | 0 | 13 pass, 0 fail, 0 skipped |
| `node scripts/run-tests.mjs` | 0 | 124 pass, 0 fail, 0 skipped |
| `npm run lint` | 0 | 0 errors, 12 warnings (the same number as before this work) |
| `npx tsc --noEmit` | 0 | clean |
| `npm run build` | 0 | 16 of 16 pages, `/recommendations` is static |

## Browser checks

Run in a real browser engine (Chromium, the Claude app's built-in browser) against the dev server, with a sample analysis holding one severe concern.

| Check | Result |
|---|---|
| Photo inside the app | Shown, with alt text "Minimalist 2% Salicylic Acid Oil Control Cleanser" |
| Photo file missing (404) | The drawing is shown |
| Photo on another website | The drawing is shown, and no request goes to that website |
| All, Budget, Mid, Premium | 5, 4, 4 and 3 products, the same picks as the mock defines |
| Premium | Treatment keeps number 2 and says "No product in this budget"; the sunscreen shows "Mid range (₹500–1,500)" |
| Keyboard | Tab enters the group, arrow keys change the budget, 2px teal outline visible |
| Option height | 58px (44px needed) |
| Load failure | Error message, then "Try again" loads the products |
| No analysis | "No analysis found. Start over" |
| Back link | Opens `/report` |
| Severe concern, no referral flag | Dermatologist banner shown |
| Footer | Disclaimer present |
| 640px | Four options on one line, picture on the left, no sideways scroll |
| 320px (dark) | Single column, no sideways scroll |
| 1280px | Light and dark both viewed |

How two of these were set up: the photo checks used temporary `image_url` values in `data/catalogue.json`, removed afterwards (the file has no changes). The load failure was forced from the browser, with no code change.

## Failure details

None.

## Coverage

The team waives the line-coverage floor, so coverage was not measured.

## Target Verification Matrix

See [build-and-test-summary.md](build-and-test-summary.md#target-verification-matrix).
