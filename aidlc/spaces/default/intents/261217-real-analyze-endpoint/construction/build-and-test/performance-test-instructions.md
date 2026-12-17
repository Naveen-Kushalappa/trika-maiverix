# Performance test instructions

## Targets

- The route answers within 18 s of the handler starting (NFR1.1); the user sees under 20 s (US-4 AC3).
- Gemini may use up to 12 s; Groq gets the time left, up to 6 s, and is skipped under 3 s (NFR1.2).
- Validation, summary checks and the template summary take well under 50 ms (NFR1.3).

## Automated (Node, fake clock)

`node scripts/run-tests.mjs __tests__/analyzeService.test.ts` runs the deadline tests with hanging fake providers and a fake clock: "the whole route ends at 18 s", "a provider is limited by the time left from the handler start", "Groq is skipped when under 3 s are left". No waiting is needed.

There is no automated timing test for NFR1.3.

## Manual (live route)

1. `npm run dev`, upload a good photo in the browser, read the `/api/analyze` request time in the Network tab. Repeat at least 5 times.
2. Failure path: with `GROQ_API_KEY` removed and a wrong `GEMINI_MODEL`, upload a photo; the error must arrive by about 18 s, not later.
3. On the host (once deployed), read the `ms` field of the request log line.

No load test is in scope: the in-memory daily cap (default 150) bounds the volume, and no performance-validation stage is planned.
