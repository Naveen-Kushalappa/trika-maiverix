# Unit Test Instructions — B4 recommend route and AI provider layer

## Framework

Node's built-in `node:test` with `node:assert/strict`. No framework, no mocking library, no new dependency. The existing runner `scripts/run-tests.mjs` adds `--experimental-transform-types` only when the installed Node still knows it. Node 22 or newer is required.

## Run this work's tests

Run from the workspace root:

```bash
node scripts/run-tests.mjs __tests__/readLimited.test.ts __tests__/recommendInput.test.ts __tests__/recommendWhy.test.ts __tests__/llmConfigBudgetCache.test.ts __tests__/llmProviders.test.ts __tests__/recommendService.test.ts __tests__/recommendClient.test.ts __tests__/recommendSecurity.test.ts __tests__/recommendations.test.ts
```

Before the implementation exists the new tests must fail (the Red run); after it, the same command must pass. The whole suite runs with `npm test`.

## Coverage

About 70 new tests across 8 files, plus edits to `__tests__/recommendations.test.ts` (Standard strategy: 5 to 8 per component, with extra cases for each failure kind). The team waived the 80% line-coverage floor for this hackathon and the project has no coverage tool, so no line figure is measured. Build and Test runs the whole suite.

## Mocking and test data

- No real network and no key: providers are fake objects, and the adapters get a fake `fetch`.
- Time: tests pass a fake clock and a fake timer, so deadlines and day changes need no waiting.
- Data: small fixtures written in the tests, plus the real `data/catalogue.json` read inside the template and the T4-style tests (never inside a module under test). Expected values are written out in the tests, not computed with the code under test.
- Logging: the logger is passed in, and tests capture every line.

## Conventions

Plain `test()` calls, no `describe`; modules are imported by relative path with the `.ts` extension; spec vocabularies are looped from the `as const` lists so a missing value fails a test; globals are mocked on `globalThis` and restored in `finally`.
