# Build instructions — AM/PM routine

## Prerequisites

- Node 22 or newer and `npm install` (no new dependency was added).
- No environment variable is needed: the routine is built in the browser from data already on the page. No key, no network call.

## Build commands

Run from the workspace root:

```bash
npm test
npm run lint
npm run build
npx tsc --noEmit
```

## Build verification

- `npm test` exits 0 with every test passing, including `__tests__/routine.test.ts` (7 tests).
- `npm run lint` exits 0 with no errors (12 warnings existed before this work).
- `npm run build` exits 0 and lists `/recommendations` as a static page.
- `npx tsc --noEmit` prints nothing.

## Manual check

Save an analysis in the browser (`sessionStorage` key `df_analysis`), open `/recommendations` and wait for the products: a morning card and a night card appear below the product steps; sunscreen is only in the morning card; changing the budget tab changes both cards.

## Troubleshooting

- No routine card: it only shows once the products have loaded and there is at least one. An error or an empty answer hides it by design.
- A test fails with `ERR_MODULE_NOT_FOUND` for `lib/routine.ts`: the module is missing or misnamed.
