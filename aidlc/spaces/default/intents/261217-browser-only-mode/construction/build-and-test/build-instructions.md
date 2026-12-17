# Build instructions — Browser-only mode

> **Written after development.** The code was built earlier (commit `ad4bc71`); these checks were run on today's code.

Inputs: `code-generation-plan.md`, `unit-test-instructions.md` and `code-summary.md` in `construction/code-generation/`.

## Prerequisites

Node 22 or newer and `npm install`. No new dependency and no new environment variable.

## Build commands

```bash
npm test
npm run lint
npm run build
npx tsc --noEmit
```

## Build verification

- `npm test` exits 0, including `__tests__/browserAnalysis.test.ts` (5 tests).
- `npm run lint` exits 0 with no errors (12 old warnings).
- `npm run build` exits 0; `npx tsc --noEmit` prints nothing.

## Manual check (not run)

Build with `NEXT_PUBLIC_REPORT_SOURCE=browser`, upload a face photo and confirm the network panel shows no request to `/api/analyze` and the report opens.
