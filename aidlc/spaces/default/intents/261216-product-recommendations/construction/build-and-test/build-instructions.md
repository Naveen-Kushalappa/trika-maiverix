# Build Instructions

## Prerequisites

- Node 22 or newer. This machine runs Node v26.13.1.
- Dependencies already installed (`node_modules/`). To install on a fresh clone: `npm install`.
- No environment variables are needed for this work. The recommendations page uses a mock, so no AI provider key is read.

## Build

- `npm run build` (runs `next build` with Turbopack; Cache Components on).
- Expected: exit 0, and `○ /recommendations` in the route list as static.
- Side effect: it rewrites `tsconfig.tsbuildinfo`, which has no committed copy.

## Verification

- Type check: `npx tsc --noEmit` (exit 0, no output).
- Lint, whole project: `npm run lint` (0 errors; 9 warnings, all in `__tests__/cameraCapture.test.ts`, which this work did not touch).
- Tests: `node scripts/run-tests.mjs` (the whole suite) or one file, for example `node scripts/run-tests.mjs __tests__/recommendations.test.ts`.

## Troubleshooting

- `npm test` fails on this machine with `node: bad option: --experimental-transform-types`. The script in `package.json` passes a flag that Node 26 no longer accepts. `package.json` is the team's file and was not edited. Use `node scripts/run-tests.mjs` until the script is changed.
- A `MODULE_TYPELESS_PACKAGE_JSON` warning appears for each test file because `package.json` has no `"type"` field. It is harmless.
- The route list should show `ƒ /api/analyze` as dynamic; that is how it was before this work.
