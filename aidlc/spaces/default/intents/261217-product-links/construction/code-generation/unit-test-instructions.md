# Unit Test Instructions — Product links

## Framework

Node's built-in `node:test` with `node:assert/strict`. No framework, no mocking library, no new dependency. The existing runner `scripts/run-tests.mjs` adds `--experimental-transform-types` when the installed Node still knows it. Node 22 or newer is required.

## Run this work's tests

Run from the workspace root:

```bash
node scripts/run-tests.mjs __tests__/productLinks.test.ts
```

The whole suite runs with `npm test`.

## Coverage

About 6 tests in 1 new file. The team waived the 80% line-coverage floor for this hackathon and the project has no coverage tool, so no line figure is measured. Build and Test runs the whole suite.

## Mocking and test data

- No network, key or AI: the helper is pure.
- Data: small product objects written in the test, plus one real product from `data/catalogue.json` to check that no other field reaches the URL. Expected URLs are written out, not computed with the code under test.
