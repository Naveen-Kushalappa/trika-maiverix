# Unit Test Instructions — Allergies and edit on the report page

## Framework

Node's built-in `node:test` with `node:assert/strict`. No framework, no mocking library, no new dependency. The existing runner `scripts/run-tests.mjs` adds `--experimental-transform-types` when the installed Node still knows it. Node 22 or newer is required.

## Run this work's tests

Run from the workspace root:

```bash
node scripts/run-tests.mjs __tests__/userEdits.test.ts __tests__/recommend.test.ts __tests__/recommendInput.test.ts __tests__/recommendClient.test.ts __tests__/recommendService.test.ts
```

Before the implementation exists the new cases must fail (the Red run); after it, the same command must pass. The whole suite runs with `npm test`.

## Coverage

About 12 new cases: a new `userEdits` test file plus allergy cases in four existing files. The team waived the 80% line-coverage floor for this hackathon and the project has no coverage tool, so no line figure is measured. Build and Test runs the whole suite.

## Mocking and test data

- No network, key or AI: providers are the existing fake providers, fetch is the existing fake fetch, and the real `data/catalogue.json` is used for the "no flagged ingredient in any pick" check.
- Expected values are written out in the tests, not computed with the code under test.
