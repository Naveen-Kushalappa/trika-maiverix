# Unit Test Instructions — Demo load readiness

## Framework

Node's built-in `node:test` with `node:assert/strict`. No framework, no mocking library, no new dependency. The existing runner `scripts/run-tests.mjs` adds `--experimental-transform-types` when the installed Node still knows it. Node 22 or newer is required.

## Run this work's tests

Run from the workspace root:

```bash
node scripts/run-tests.mjs __tests__/analyzeOutcome.test.ts __tests__/loadTest.test.ts __tests__/recommendService.test.ts __tests__/llmConfigBudgetCache.test.ts __tests__/recommendSecurity.test.ts
```

Before the implementation exists the new cases must fail (the Red run); after it, the same command must pass. The whole suite runs with `npm test`.

## Load run (not part of `npm test`)

After a production build, with a server started by `next start`, run from the workspace root:

```bash
node scripts/load-test.mjs http://localhost:3125 --route both --users 50
```

It exits with an error when any request ends in a 5xx or the 95th-percentile time is over 5 s (recommend) or 20 s (analyze).

## Coverage

About 14 new cases: the fallback rule, the script's statistics and verdict, the limits, the caps and the route time limits. The team waived the 80% line-coverage floor for this hackathon and the project has no coverage tool, so no line figure is measured. Build and Test runs the whole suite and the load run.

## Mocking and test data

- No network, key or AI in the unit tests: providers are the existing fake providers and the clock is the existing fake clock; the script's statistics are tested on fixed lists of results.
- The load run is the only part that uses real providers, and only when the server it targets has keys.
