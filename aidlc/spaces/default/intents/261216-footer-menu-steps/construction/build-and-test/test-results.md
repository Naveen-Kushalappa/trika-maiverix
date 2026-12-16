# Test Results: Footer Links, Header Menu and Step Icons

Run on 2026-12-16, Node v26.13.1, from the workspace root.

## Build

- `npm run build`: success, exit 0. Cache Components on. 14 static pages generated. `/about`, `/disclaimer`, `/faq`, `/privacy` and `/terms` are `○` prerendered static routes; `/api/analyze` stays dynamic.
- `npx tsc --noEmit`: exit 0, no errors.
- `npx eslint` on the changed and new files: exit 0, no errors or warnings.

## Tests

| Command | Total | Passed | Failed | Skipped |
|---------|-------|--------|--------|---------|
| `node scripts/run-tests.mjs __tests__/site.test.ts __tests__/pages.test.ts` | 19 | 19 | 0 | 0 |
| `node scripts/run-tests.mjs` (full suite) | 47 | 47 | 0 | 0 |
| `npm test` | not run | n/a | n/a | n/a |

`npm test` fails at start-up on Node v26 (`node: bad option: --experimental-transform-types`) because of the `test` script in `package.json`, the person's file. It failed the same way before this work, so it is a known item, not a result of these changes. No tests ran through it.

## Failure details

None in the commands above.

## Coverage

No coverage tool is configured, and no coverage floor applies (express scope, Minimal strategy).

## Where checks ran

All checks ran in Node. The tests read plain data and page files as text. Nothing ran in a DOM emulator or a real browser.

## Target Verification Matrix

See `build-and-test-summary.md`.
