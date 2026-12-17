# Test Results

Run on 2026-12-17 on the branch `fix/noimage-filter`, with the changes not yet committed.

## Commands

| Check | Command | Result |
|---|---|---|
| This work's tests | `node scripts/run-tests.mjs` with the four changed test files | 52 passed, 0 failed, 0 skipped |
| Whole suite | `node scripts/run-tests.mjs` | 353 passed, 0 failed, 0 skipped (350 before the change) |
| Lint | `npm run lint` | Exit 0: 0 errors, 12 warnings, none on changed lines |
| Build | `npm run build` | Exit 0, TypeScript included |

There were no failures. No coverage report was made, because the team set no minimum.

## Browser checks

Run in the desktop app's built-in browser (a real Chromium engine) against the local development server, during Code Generation. They used a sample face photo and a fixed answer in place of the AI. The code has not changed since.

| Check | Result |
|---|---|
| Filtered result: the exact warning shows, the result is saved, and the page stays on `/upload` | Pass |
| "Continue to report" is 48 px high and opens `/report` with the Enter key, with no second `/api/analyze` call | Pass |
| "Analyse my skin" is off while the warning shows | Pass |
| "Upload Photo" on the warning goes to `/consent`, and the warning is gone | Pass |
| Hidden-face result: the retake message shows and nothing is stored | Pass |
| Result with no filter: `/report` opens with no warning | Pass |

## Not run

- A real filtered photo with the real AI. How often the AI notices a filter, or wrongly reports one, is unknown.
- A screen reader, a phone, and dark mode.
