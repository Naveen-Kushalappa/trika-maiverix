# Unit Test Instructions — u1-ingredient-vocabulary

## Framework

Node's built-in `node:test` with `node:assert/strict`. No framework, no mocking library, no new dependency. The existing runner `scripts/run-tests.mjs` adds `--experimental-transform-types` only when the installed Node still knows it. Node 22 or newer is required.

## Run this Unit's tests

Run from the workspace root:

```bash
node scripts/run-tests.mjs __tests__/ingredientMap.test.ts
```

Before the implementation exists this command must start and fail on the new tests (the Red run); after it, the same command must pass.

## Coverage

About 12 tests for the three functions and the marker (Standard strategy). The team waived the 80% line-coverage floor for this hackathon, and the project has no coverage tool, so no line figure is measured. Build and Test runs the whole suite with `npm test`.

## Mocking and test data

No mocks: the module is pure. Test data is written in the test file. The catalogue's ingredient names are read from `data/catalogue.json` with `node:fs` inside the test only (the module itself reads nothing); if the file is unavailable the test names the ingredients inline instead.

## Conventions

Plain `test()` calls, no `describe`; the module is imported by relative path with the `.ts` extension; the spec vocabularies are looped with `as const` so a missing code fails a test.
