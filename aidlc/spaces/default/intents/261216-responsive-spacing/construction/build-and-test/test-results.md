# Test Results: Responsive Layout and Tighter Spacing

Run on 2026-12-16, Node v26.13.1, from the workspace root.

## Build

- `npm run build`: success, exit 0. Cache Components on. 14 static pages generated; all routes `○` prerendered except `/api/analyze` (dynamic, as before).
- `npx tsc --noEmit`: exit 0, no errors.
- `npx eslint` on the changed and new files: exit 0, no errors or warnings.

## Tests

| Command | Total | Passed | Failed | Skipped |
|---------|-------|--------|--------|---------|
| `node scripts/run-tests.mjs __tests__/layout.test.ts` | 9 | 9 | 0 | 0 |
| `node scripts/run-tests.mjs` (full suite) | 56 | 56 | 0 | 0 |
| `npm test` | not run | n/a | n/a | n/a |

`npm test` fails at start-up on Node v26 (`node: bad option: --experimental-transform-types`) because of the `test` script in `package.json`, the person's file. It failed the same way before this work. No tests ran through it.

## Failure details

None in the commands above.

## Coverage

No coverage tool is configured, and no coverage floor applies (express scope, Minimal strategy).

## Where checks ran

All checks ran in Node. The tests parse the shared class strings and read page files as text. Nothing ran in a DOM emulator or a real browser, so how the pages look at each width is not tested.

## Target Verification Matrix

See `build-and-test-summary.md`.
