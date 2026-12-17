# Unit Test Instructions: filter warning

## Setup

Node's built-in `node:test` and `node:assert/strict`. Nothing to install or configure. `scripts/run-tests.mjs` is used because plain `npm test` fails on Node 26, which no longer accepts `--experimental-transform-types`.

## Run this work's tests

From the workspace root:

```bash
node scripts/run-tests.mjs __tests__/contract.test.ts __tests__/analyzePrompt.test.ts __tests__/analyzeOutcome.test.ts __tests__/analyzeService.test.ts
```

## What the tests cover

| Requirement | Test file | Check |
|---|---|---|
| FR1.1 | `__tests__/analyzePrompt.test.ts` | The instructions ask for a full analysis of a filtered photo with a visible face, and no longer list a filter as a reason to refuse |
| FR1.2 | `__tests__/contract.test.ts` | A usable result keeps `filter_detected`; the other four reasons are cleared |
| FR1.2 | `__tests__/analyzeService.test.ts` | The server returns a filtered photo's full result from one AI call |
| FR1.3 | `__tests__/analyzeOutcome.test.ts` | A not-usable result still gives the retake message and stores nothing (existing test) |
| FR2.1, FR2.2 | `__tests__/analyzeOutcome.test.ts` | A usable filtered result gives the exact warning text and is stored |
| FR2.5 | `__tests__/analyzeOutcome.test.ts` | A usable result with no filter gives no warning |

FR2.3, FR2.4 and NFR3 are page behaviour. Pages have no automated tests in this project, so they are checked in the browser with a fixed answer in place of the AI.

## Expected coverage targets

No minimum: the team waived the line-coverage floor. The whole existing suite must stay green, which Build and Test checks.

## Mocking and test data

- Use the fakes in `__tests__/analyzeFakes.ts`. No test calls a real AI provider or uses a real photo.
- Restore any changed global in `finally`.
