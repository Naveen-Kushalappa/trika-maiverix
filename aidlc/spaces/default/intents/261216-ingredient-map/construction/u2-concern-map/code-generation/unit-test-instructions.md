# Unit Test Instructions — u2-concern-map

## Framework

Node's built-in `node:test` with `node:assert/strict`. No framework, no mocking library, no new dependency. The existing runner `scripts/run-tests.mjs` adds `--experimental-transform-types` only when the installed Node still knows it. Node 22 or newer is required.

## Run this Unit's tests

u2's tests share the test file with u1 (ADR-001), so the command runs both Units' cases. Run from the workspace root:

```bash
node scripts/run-tests.mjs __tests__/ingredientMap.test.ts
```

Before the implementation exists the new u2 cases must fail (the Red run) while u1's cases still pass; after it, the same command must pass.

## Coverage

About 10 new tests for two functions and two tables (Standard strategy). The team waived the 80% line-coverage floor for this hackathon, and the project has no coverage tool, so no line figure is measured. Build and Test runs the whole suite with `npm test`.

## Mocking and test data

No mocks: the module is pure. Test data is written in the test file. The expected table rows are written out in the test (not read from the module), so a wrong entry in the module fails a test.

## Conventions

Plain `test()` calls, no `describe`; the module is imported by relative path with the `.ts` extension; the nine concern values are looped from `CONCERN_TYPES` so a missing concern fails a test.
