# Test Results: About Us Content

Run on 2026-12-17 with Node v26.13.1, on branch `fix/aboutus` with the change uncommitted.

## Build

`npm run build`: success, 16 pages generated, `/about` static.

## Tests

| Command | Total | Passed | Failed | Skipped |
|---------|-------|--------|--------|---------|
| `node scripts/run-tests.mjs __tests__/pages.test.ts` | 9 | 9 | 0 | 0 |
| `node scripts/run-tests.mjs` (full suite) | 325 | 325 | 0 | 0 |

- `npm run lint`: 0 errors, 12 warnings, none in files this work changed.
- `npx --no-install tsc --noEmit`: clean.
- `npm test`: does not start on this machine. Node 26 rejects `--experimental-transform-types`. This is from before this work; the same test files all pass through `scripts/run-tests.mjs`.

## Browser check

`/about` on the dev server in a real browser engine (the app's built-in Chromium browser), at desktop and 375 px widths: heading "About Us", the intro, the five headings in order, 8 paragraphs, no links in the page body, no sideways scrolling, no console errors.

## Coverage

No coverage minimum (team decision), so no coverage run.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|-----------|--------|----------|--------|----------|--------------|---------|
| NFR1 | requirements.md | No other page, the shared layout or the footer line changes | Only the `about` entry and one unused import changed in `lib/pages.ts` | `git diff`; the other page tests pass | build-and-test | Met |
| NFR2 | requirements.md | Full suite, lint and build pass | 325 of 325 tests, 0 lint errors, build succeeds | Commands above | build-and-test | Met |
