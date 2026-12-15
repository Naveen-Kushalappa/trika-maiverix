# Test Results

## Build

- `npm run build` (Node v26.13.1, Next.js 16.5.1): success. Routes built: `/`, `/api/analyze`, `/consent`, `/report`, `/upload`, `/upload/guide`.
- `npx tsc --noEmit`: clean (run during Code Generation).

## Tests

| Command | Result |
|---|---|
| `node --experimental-transform-types --test __tests__/consent.test.ts` (as first written in `unit-test-instructions.md`) | Failed to start: `node: bad option: --experimental-transform-types` (Node v26 no longer accepts the flag). Not a test failure. |
| `npm test` after the fix below | 27 tests, 27 pass, 0 fail, 0 skipped |
| `node scripts/run-tests.mjs __tests__/consent.test.ts` | 9 tests, 9 pass, 0 fail |

The 27 tests are the 9 new consent tests and the 18 that existed before.

## In-stage fix (1 of 2 attempts)

`npm test` failed on this machine because `package.json` hard-coded a Node flag that Node v26 removed. You chose to make it work on both. I added `scripts/run-tests.mjs`, which adds the flag only when `process.allowedNodeEnvironmentFlags` lists it, and pointed the `test` script at it. The consent test command in `unit-test-instructions.md` is replaced by `node scripts/run-tests.mjs __tests__/consent.test.ts`; the plan and test instructions files themselves were left as approved. Only Node v26 was tried here; the older-Node path (flag added) was not run.

## Lint

`npm run lint`: 154 problems repo-wide before this work (75 errors, 79 warnings). The consent files lint clean. Two errors on lines this work did not change: `app/report/page.tsx:28` and `app/upload/guide/page.tsx:41`. Lint is not a target of this work.

## Not run

- Browser checks listed in `unit-test-instructions.md` (redirects, disabled button, phone layout): no browser engine was run here, so the page behaviour is `Unverified` in a real browser.

## Coverage

No coverage tool is configured and no floor is set for the `express` scope.
