# Unit Test Instructions — A3, A4 and A5 real skin analysis

## Framework

Node's built-in `node:test` with `node:assert/strict`. No framework, no mocking library, no new dependency. The existing runner `scripts/run-tests.mjs` adds `--experimental-transform-types` only when the installed Node still knows it. Node 22 or newer is required.

## Run this work's tests

Run from the workspace root:

```bash
node scripts/run-tests.mjs __tests__/contract.test.ts __tests__/analyzePrompt.test.ts __tests__/analyzeSummary.test.ts __tests__/analyzeUpload.test.ts __tests__/analyzeService.test.ts __tests__/analyzeOutcome.test.ts __tests__/llmProviders.test.ts __tests__/recommendSecurity.test.ts
```

Before the implementation exists the new tests must fail (the Red run); after it, the same command must pass. The whole suite runs with `npm test`.

## Coverage

About 60 new tests across 6 files, plus small edits to `llmProviders.test.ts` and `recommendSecurity.test.ts`. The team waived the 80% line-coverage floor for this hackathon and the project has no coverage tool, so no line figure is measured. Build and Test runs the whole suite.

## Mocking and test data

- No real network, no key and no real photo: providers are fake objects, the adapters get a fake `fetch`, and photos are tiny byte arrays built in the tests (a JPEG header, a PNG header, plain text, an empty file).
- Time: tests pass a fake clock and a fake timer, so deadlines and day changes need no waiting.
- Data: the SPEC §8 example and small fixtures written in the tests; expected values are written out, not computed with the code under test.
- Logging: the logger is passed in, and tests capture every line.

## Conventions

Plain `test()` calls, no `describe`; modules are imported by relative path with the `.ts` extension; vocabularies are looped from the `as const` lists so a missing value fails a test; globals are mocked on `globalThis` and restored in `finally`.
