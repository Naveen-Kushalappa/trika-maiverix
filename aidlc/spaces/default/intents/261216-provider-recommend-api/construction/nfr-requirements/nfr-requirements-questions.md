# NFR Requirements Questions — B4 recommend route and AI provider layer

The requirements already fix the 4.5-second deadline, the keys-only-on-the-server rule, the no-logging rule, the daily cap, the kill switch and the template fallback. This stage turns them into measurable targets. Two numbers and choices are still open.

## Q1. [Developer] What hard cap should each AI request have on its answer length?

Why it matters: the output is billed and slows the answer. The longest useful answer is about 5 products with one sentence of up to 300 characters each, as JSON, which is roughly 400 tokens. If a model is allowed to run on, it can add cost and miss the deadline.

- A. 600 tokens (the 400-token need plus a margin for JSON and keys)
- B. 400 tokens (tight; a longer answer is cut off and falls back to the template)
- C. 1,000 tokens (generous)
- X. Other (please specify)

[Answer]: A

## Q2. [Developer] Should the route remember recent answers so that repeated identical requests do not call the AI again?

Why it matters: on the page, tapping Budget, Mid and Premium each sends a new request, so one visit can cost two to four AI calls. A small in-memory cache would make a repeat tap instant and free. It would keep generated text (derived from the user's analysis) in the server's memory for a few minutes, never on disk and never logged, and the project rule is to be careful with user data.

- A. No cache: every request calls the AI (simplest, and nothing user-related is kept, but repeated taps cost more)
- B. A small in-memory cache: the key is a hash of the cleaned analysis and tier, at most 100 entries, 10 minutes each, lost on restart
- X. Other (please specify)

[Answer]: B (note: the approved requirements list caching as out of scope; this answer adds a small in-memory cache, recorded in the NFR documents as superseding that line)
