# Unit Test Instructions — Matching functions (B3)

## Framework

Node's built-in `node:test` with `node:assert/strict`. No framework, no mocking library, no new dependency. The existing runner `scripts/run-tests.mjs` adds `--experimental-transform-types` only when the installed Node still knows it. Node 22 or newer is required.

## Run this work's tests

Run from the workspace root:

```bash
node scripts/run-tests.mjs __tests__/recommend.test.ts
```

Before the implementation exists this command must start and fail on the new tests (the Red run); after it, the same command must pass.

## Coverage

About 14 tests (Minimal strategy: one per requirement, plus T4 on the real catalogue). The team waived the 80% line-coverage floor for this hackathon and the project has no coverage tool, so no line figure is measured. Build and Test runs the whole suite with `npm test`.

## Mocking and test data

No mocks: the module is pure. Most tests use a small fixture catalogue written in the test file. The T4 tests read `data/catalogue.json` with `node:fs` inside the test only (the module itself reads nothing). Expected values are written out in the tests, not computed with the module's own functions.

## Conventions

Plain `test()` calls, no `describe`; modules are imported by relative path with the `.ts` extension; spec vocabularies (steps, tiers, concerns) are looped from the `as const` lists so a missing value fails a test.
