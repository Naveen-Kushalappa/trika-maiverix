# Test Results: DailyFace Homepage

Run on 2026-12-16 on Node v26.13.1, from the workspace root.

## Build

| Command | Exit code | Result |
|---------|-----------|--------|
| `npm run build` | 0 | Success. Compiled, type-checked, 9 static pages generated. `/` and the other pages prerender; `/api/analyze` is dynamic. |
| `npx tsc --noEmit` | 0 | No errors. |
| `npx eslint app/layout.tsx app/page.tsx app/_components lib/site.ts __tests__/site.test.ts` | 0 | No findings. |

## Tests

| Command | Total | Passed | Failed | Skipped |
|---------|-------|--------|--------|---------|
| `node scripts/run-tests.mjs __tests__/site.test.ts` (this work's command) | 8 | 8 | 0 | 0 |
| `node scripts/run-tests.mjs` (full suite: 28 existing plus 8 new) | 36 | 36 | 0 | 0 |
| `npm test` | not run | n/a | n/a | n/a |

`npm test` exited at start-up with `node: bad option: --experimental-transform-types`. The `test` script in `package.json` passes that flag directly and Node v26.13.1 rejects it. No test ran. This was already true before this work, `package.json` was not changed by it, and this work's own command (above) is the runner script. Not counted as a failure of this work's tests, but it is a failing project command on this machine; see the summary.

The 8 new tests: header links in order (FR2.3), footer links (FR3.3), exact copyright line (FR3.1), disclaimer text (FR3.2), app name and description (FR5.1), every link target internal (FR2.3, FR3.3), homepage has no starter content and keeps the Get started link (FR4.2, FR4.4), layout renders header and footer (FR1.1). Tests 7 and 8 read the page files as text; they ran in Node.

## Coverage

No line-coverage floor applies (express scope, Minimal strategy), so no coverage run was made.

## Browser behaviour

Nothing here ran in a browser. No DOM emulator or real browser engine exists in the project. The browser checks listed in `construction/code-generation/unit-test-instructions.md` were not run.

## Target Verification Matrix (finalized)

See `build-and-test-summary.md`.
