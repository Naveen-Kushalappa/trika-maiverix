# Performance Requirements — B4 recommend route and AI provider layer

Sources: `requirements.md` (NFR1, FR5.2) and the questions file (Q1, Q2). The route answers `POST /api/recommend`; the only slow part is the AI call, so the numbers below are mostly time limits for it.

| ID | Requirement | Inherits | How it is checked |
|---|---|---|---|
| NFR1.1 | The route has one deadline of 4.5 seconds, counted from the moment the handler starts. The answer is sent before 5 seconds even when both providers hang. A host cold start is outside this figure. | NFR1 | A test with fake providers that never answer, using shortened deadlines, proves the route returns template sentences within the deadline. |
| NFR1.2 | Gemini may take up to 2.5 seconds or the time left, whichever is less. Groq gets the time left, up to 1.5 seconds, and is skipped when less than 0.5 seconds remain. Both calls carry an abort signal. | NFR1 | Tests with fake slow providers check each limit, the skip and the abort. |
| NFR1.3 | Choosing the products without any AI (validation, B3 picking, checks, assembling the answer) takes under 100 milliseconds for the 44-product catalogue on a developer laptop. | NFR1 | One timing test with a loose bound (500 ms) so it does not fail on a slow machine, plus the real figure noted in the build summary. |
| NFR1.4 | A repeated identical request that hits the cache (NFR5.6) returns without any AI call and in under 50 milliseconds of route time. | NFR1 | A test with a counting fake provider shows zero calls on the second request. |
| NFR1.6 | The provider time adds up to at most 4.0 seconds (2.5 plus 1.5), so the 4.5-second deadline matters when the work before the calls (reading the body, choosing the products) is slow, and it is what stops a hang. The tests reach it by shortening the limits and by using a replaceable clock, not by waiting. | NFR1 | The deadline tests of NFR1.1 with a fake clock. |
| NFR1.5 | The final steps (checking each sentence, assembling the answer) fit in the 0.5 seconds between the 4.5-second deadline and the 5-second limit. | NFR1 | Covered by NFR1.1 and NFR1.3. |

Throughput is not a goal: this is a hackathon demo with single-digit simultaneous users. No load test is planned.
