# Code Summary — camera-switch-fix

## Files created / modified

| File | Change |
|------|--------|
| `lib/cameraCapture.ts` | Added optional `facingMode: 'user' \| 'environment' = 'environment'` parameter to `openCamera`; updated JSDoc (FR1) |
| `app/upload/page.tsx` | Added `facingMode` state, passed it to `openCamera`, added `handleFlipCamera` async function with try/catch error handling, added "Flip camera" button with `data-testid="btn-flip-camera"` between Take Photo and Cancel (FR2) |
| `__tests__/cameraCapture.test.ts` | Added targeted regression test: `openCamera(video, 'user')` asserts `getUserMedia` receives `{ facingMode: 'user' }` |

## Key implementation decisions

- Default `facingMode` remains `'environment'` (back camera) to preserve existing behaviour
- `handleFlipCamera` stops the current stream, toggles facing mode (environment ↔ user), re-opens camera with the new mode
- On `NotFoundError` / `NotAllowedError` during flip, `facingMode` reverts to `'environment'` and a `console.warn` is logged (no toast component available)

## Test coverage summary

- `cameraCapture.test.ts`: 7/7 pass (6 original + 1 new regression for `facingMode: 'user'`)
- Full suite: 401 pass, 2 fail — both failures (`layout.test.ts` lines 160/163) are pre-existing on the unchanged tree; confirmed by running against the unmodified codebase
- Lint: 0 errors, 12 pre-existing warnings
- Build: succeeded

## Tests written but not executed in this stage

None — all tests were run.

## Pre-existing failures (not introduced by this change)

`layout.test.ts` test at line 160 and 163 — container padding and card class assertions. Pre-existed before this change. Build and Test will surface these.

## Deviations from plan

None.
