# Scalability Requirements — B4 recommend route and AI provider layer

Sources: `requirements.md` (NFR5, FR6) and the questions file (Q1, Q2). The expected load is a demo: a few users at a time. What matters is that memory and cost stay bounded, not that the route scales out.

## Spend limits

| ID | Requirement | Inherits | How it is checked |
|---|---|---|---|
| NFR5.1 | A route call makes at most one call to each provider (two in all). | NFR5 | A counting fake provider in the failure-order tests. |
| NFR5.2 | Each provider request caps the answer at 600 tokens in total, counted the way the provider counts it. Because the longest useful answer is about 400 visible tokens, the settings in NFR5.3 must leave room for it; an answer that is cut off is a provider failure (NFR4.6), never a silent partial. | NFR5 | A test reads the request a fake `fetch` receives, and one test feeds a cut-off answer. |
| NFR5.3 | The model's hidden reasoning is switched off or set to its lowest setting in each request (the exact provider fields are chosen in NFR Design and recorded in the request test), so reasoning cannot use up the cap. | NFR5 | The same request check. |
| NFR5.4 | After `LLM_DAILY_CALL_CAP` provider calls in a UTC day (default 300; an invalid value means the default), all calls use template sentences until the next day. Only calls actually made are counted. | NFR5 | Tests with a fake clock around midnight UTC and with invalid values. |
| NFR5.5 | When `LLM_DISABLED` is `1`, no provider is called. | NFR5 | A test with a counting fake provider. |
| NFR5.6 | A small in-memory cache returns the earlier sentences for a repeated identical request. An entry holds only the sentences keyed by product ID, the products themselves are chosen again each time by B3, and the entry holds no analysis text. The key is a keyed hash (HMAC-SHA256 with a random secret made when the process starts) of the cleaned analysis and tier, so it cannot be rebuilt from outside. At most 100 entries; each lasts 10 minutes; the oldest is dropped first. | NFR5 | Tests for hit, expiry, the 100-entry bound and the entry's contents. |
| NFR5.7 | The hard limits sit outside the code: the prepaid Gemini balance (₹500, auto-reload off) and the monthly spend cap in Google AI Studio (₹300). The owner confirms both before any public demo; the README's environment note says so. | NFR5 | A manual pre-demo check, listed in the README. |
| NFR5.11 | A cache hit is served even when the kill switch is on or the daily cap is reached, because it makes no provider call. A hit counts nothing against the cap. | NFR5 | Tests with the switch on and the cap reached. |
| NFR5.12 | Only complete answers written by an AI provider are cached. Template-only answers, answers from the kill switch or cap, and failed calls are never cached, so a timeout cannot pin template sentences for 10 minutes. | NFR5 | Tests that each of those cases leaves the cache empty. |

## Memory and instances

| ID | Requirement | Inherits | How it is checked |
|---|---|---|---|
| NFR5.8 | Everything the route keeps in memory is bounded: the cache holds at most 100 entries, the daily counter is one number plus its day, and no list grows with the number of requests. | NFR5 | Tests insert more than 100 entries and run many requests, then check the sizes. |
| NFR5.9 | The route is stateless apart from those two in-memory items. Running several instances is safe: each has its own cache and counter, so the daily cap and cache hits are per instance, and on a serverless host the cache may rarely hit. The prepaid balance and the Google spend cap remain the shared limit. | NFR5 | Reasoned in the design; no multi-instance test. |

Not required: horizontal scaling, queues, a shared cache or counter store, or rate limiting by caller (the per-IP limit was dropped).
