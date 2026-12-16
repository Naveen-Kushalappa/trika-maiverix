# Test Results

## Build

- `npm run build`: success, exit 0. 15 static pages generated. `/recommendations` is prerendered (`○`). Every route is `○` except `/api/analyze`, which is `ƒ` as before.

## Type check and lint

- `npx tsc --noEmit`: exit 0, no output.
- `npx eslint` on the 6 new or changed source files and the 2 new test files: exit 0, no output.
- `npm run lint` (whole project): 0 errors, 9 warnings, all unused-variable warnings in `__tests__/cameraCapture.test.ts`, a file this work did not change.

## Tests

| Command | Total | Passed | Failed | Skipped |
|---------|-------|--------|--------|---------|
| `node scripts/run-tests.mjs __tests__/recommendations.test.ts` | 8 | 8 | 0 | 0 |
| `node scripts/run-tests.mjs __tests__/mockRecommend.test.ts` | 6 | 6 | 0 | 0 |
| `node scripts/run-tests.mjs` (whole suite) | 104 | 104 | 0 | 0 |

The suite was 90 tests before this work and 104 after (90 plus 14 new).

- `npm test`: fails before running anything, `node: bad option: --experimental-transform-types`, exit 9, on Node v26.13.1. This is the script in `package.json`, not a test failure. `package.json` was not edited.

## Coverage

No coverage report was run. The team waived the 80% line-coverage floor for this work; no threshold is set.

## Protected files

`git status` shows no change to `package.json`, `package-lock.json`, `data/catalogue.json` or `lib/catalogue.ts`.

## Not run

No browser check ran: not the selector at 320, 640 and 1024 px, not the loading text, not the "Try again" button, not focus outlines or light and dark appearance. The page has no automated test (team rule), so those behaviours are checked only by lint, type check and build.

## Loop-Back Log

None.
