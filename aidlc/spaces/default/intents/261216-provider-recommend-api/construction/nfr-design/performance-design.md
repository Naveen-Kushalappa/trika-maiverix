# Performance Design — B4 recommend route and AI provider layer

Sources: `performance-requirements.md` (NFR1.x) and the module map in `logical-components.md`.

## One deadline, passed down

- The service reads the clock when it starts and keeps `deadline = start + 4500 ms`. It never waits on anything without a timer tied to that deadline. (NFR1.1)
- **Gemini:** its call may use `min(2500 ms, time left)`. **Groq:** it is tried only if at least 500 ms are left, and may use `min(1500 ms, time left)`. The two provider limits add up to 4000 ms at most, so the deadline matters when the earlier work (reading the body, choosing the products) is slow, and it is the stop for any hang. (NFR1.2, NFR1.6)
- Each call gets an `AbortController`. A timer aborts it at its limit, and the abort makes the call fail with the class `timeout`. A call that is still running when the deadline passes is aborted the same way. (NFR1.1, NFR1.2)
- The timer and the clock are passed in (`deps.now`, `deps.setTimer`), so tests use a fake clock and hanging fake providers with shortened limits and prove the route returns without really waiting. (NFR1.1, NFR1.6)

## Work that is not the AI

- The catalogue (44 products) is read once when the module loads and kept in memory. Choosing the products, the sentence checks and the assembly are plain loops, well under 100 ms. (NFR1.3, NFR1.5)
- The B6 guard builds its ingredient vocabulary and a small regular expression per term each time it is called. For about 5 chosen products and roughly 100 distinct catalogue ingredient terms that is about 500 small expressions, a few milliseconds in all, so B6 is used as it is and not changed. A timing test with a loose bound watches this. (NFR1.3)

## Cache hits

A hit skips the provider step and the sentence checks (the cached sentences passed them already), so only validation, the B3 choice and the assembly remain. (NFR1.4)

## Not designed

No streaming, no parallel provider calls and no prefetching: they add cost or complexity for no gain at demo scale.
