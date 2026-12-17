# Performance Test Instructions — B4 recommend route and AI provider layer

Optional file for the Standard strategy. The requirements say throughput is not a goal and no load test is planned; this file covers only the time limits (NFR1.1 to NFR1.6) and the cache-hit speed. The plan has no performance-validation stage, so any figure that needs a live provider or a deployed host is checked by hand here.

## Automated deadline checks (fake clock, no waiting)

Run with `npm test`, or only the service tests:

```bash
node scripts/run-tests.mjs __tests__/recommendService.test.ts __tests__/llmProviders.test.ts
```

| Target | Test (`recommendService.test.ts` unless noted) |
|---|---|
| NFR1.1 deadline 4.5 s from handler start; template within the deadline when both providers hang | "both providers hanging: limits 2500 and 1500, aborted, and the answer comes within the deadline"; "the deadline starts when the handler starts, not when the service does" |
| NFR1.2 Gemini min(2500 ms, time left); Groq min(1500 ms, time left) and skipped under 500 ms left; abort signals | "Groq is skipped under 500 ms left and gets at most the time left"; `llmProviders.test.ts` abort-is-timeout tests |
| NFR1.4 an identical request is served from the cache with no provider call | "a complete AI answer is served from the cache next time" |
| NFR1.6 the two limits add up to 4.0 s, the deadline stops a slow start | the deadline tests above, with the fake clock |

The tests use a fake clock whose timer fires on the next macro-task, so a 4.5 s deadline costs no real time.

## NFR1.3 and NFR1.4 timing figure (no automated timing test exists)

The NFR Requirements ask for one timing test with a loose 500 ms bound and the real figure in the build summary. No such test was written in Code Generation. To get the figure, run a scratch script outside the repository that imports `lib/recommendService.ts`, `lib/llm/budget.ts`, `lib/llm/cache.ts` and `__tests__/recommendFakes.ts`, uses the real clock (`Date.now`, `setTimeout`), instant fake providers and the real `data/catalogue.json`, and times `handleRecommend` with `performance.now()` over a few hundred runs, once for the first call and once for an identical second call. Run it with `node --experimental-transform-types <script>.mts` from the workspace root.

Result recorded in this stage (200 runs, Node v22.23.1, a developer laptop): first call median 0.27 ms, p95 0.53 ms, max 45.48 ms (the first iteration, JIT warm-up); identical second call (cache hit) median 0.04 ms, p95 0.11 ms, max 0.30 ms. Targets: under 100 ms and under 50 ms. The script lives only in the session scratchpad; adding a permanent test with a 500 ms bound is a Code Generation follow-up, not done here.

## Timing the live route (manual, needs the owner's keys)

1. Start the app (`npm run build && npm run start`) with both keys in `.env.local`.
2. Time a cold request and a repeated one:

   ```bash
   curl -sS -o /dev/null -w 'status=%{http_code} total=%{time_total}s\n' -X POST http://localhost:3000/api/recommend -H 'content-type: application/json' --data @/path/to/analysis-body.json
   ```

   Run it three times. Expect the first (Gemini) call under 5 s and in practice under about 2.5 s, and the repeats served from the cache in a few milliseconds.
3. Timeout path: start with `GEMINI_MODEL` unset and the network blocked to Gemini only if you can (or use a local fake server); expect the answer within 5 s with template sentences and a summary log line `template` / `timeout` or `error`.
4. Record the numbers in the table below. A host cold start is outside the 4.5 s figure.

| Measure | Target | Actual | Date | By |
|---|---|---|---|---|
| Gemini call, total route time | under 5 s (provider limit 2.5 s) | not run | | |
| Groq fallback, total route time | under 5 s | not run | | |
| Cache hit, total route time | under 50 ms route time | not run | | |
| Both hang (blocked network) | answer before 5 s | not run | | |

## Not planned

No load test, no soak test, no throughput figure (single-digit simultaneous demo users).
