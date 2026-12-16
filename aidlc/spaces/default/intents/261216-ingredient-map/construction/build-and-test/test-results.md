# Test Results — Concern-to-ingredient map (B2)

Run on 2026-12-16 from the workspace root on branch `feat/B2-ingredient-map`.

## Build

`npm run build`: success. Next.js 16.5.1 compiled, ran TypeScript and prerendered 9 pages; routes `/`, `/_not-found`, `/api/analyze`, `/consent`, `/report`, `/upload`, `/upload/guide`.

## Unit tests

Distinct commands collected from `construction/u1-ingredient-vocabulary/code-generation/unit-test-instructions.md` and `construction/u2-concern-map/code-generation/unit-test-instructions.md`:

| Command | Result |
|---|---|
| `node scripts/run-tests.mjs __tests__/ingredientMap.test.ts` (identical in both Units, run once) | 22 tests, 22 pass, 0 fail (12 from u1, 10 from u2) |

## Full suite

`npm test`: 50 tests, 50 pass, 0 fail, 0 skipped (28 existing, 22 new).

## Lint

`npm run lint`: 0 errors, 9 warnings. All 9 are unused-variable warnings in `__tests__/cameraCapture.test.ts`, a file B2 did not touch.

## Integration tests

The integration checks are cases in the same test file (see `integration-test-instructions.md`) and ran as part of the commands above.

## Coverage

No coverage report: the team waived the 80% floor for this hackathon and the project has no coverage tool.

## Failures

None. No loop-back was needed (no `## Loop-Back Log`).

## Target Verification Matrix

See `build-and-test-summary.md`: five targets Met, two N/A with reasons, none Pending or Unverified.
