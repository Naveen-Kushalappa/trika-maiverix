# Unit Test Instructions — AM/PM routine

## Framework

Node's built-in `node:test` with `node:assert/strict`. No framework, no mocking library, no new dependency. The existing runner `scripts/run-tests.mjs` adds `--experimental-transform-types` when the installed Node still knows it. Node 22 or newer is required.

## Run this work's tests

Run from the workspace root:

```bash
node scripts/run-tests.mjs __tests__/routine.test.ts
```

Before `lib/routine.ts` exists the file must fail (the Red run); after it, the same command must pass. The whole suite runs with `npm test`.

## Coverage

About 6 new tests in 1 file, one per requirement group (FR1, FR2) and one for empty input. The team waived the 80% line-coverage floor for this hackathon and the project has no coverage tool, so no line figure is measured. Build and Test runs the whole suite.

## Mocking and test data

- No network, key or AI: the module is pure.
- Data: small product fixtures written in the test (with the fields `id`, `name`, `brand`, `step`, `key_ingredients`, `all_ingredients`), plus picks built from the real catalogue with `candidates` and `pickByStep` for the "only the given products" check. Expected values are written out, not computed with the code under test.
