# NFR Requirements Questions — u1-ingredient-vocabulary

The requirements already fix purity, determinism, tests, build health and type safety (NFR1 to NFR5), so one point is open.

## Q1. [Developer] Does the name lookup need a numeric speed target?

Why it matters: B3 will call the lookup for every ingredient of every catalogue product (roughly 50 products with about 20 names each, so about 1,000 calls per recommendation). The lookup is a table read, so it is far below any speed a person would notice.

- A. No numeric target; a plain table lookup is enough, and the performance document is not produced for this library Unit
- B. Set a target (for example 1,000 lookups in under 10 ms) and add a timing test
- X. Other (please specify)

[Answer]: A (the person's words: "As long as no AI usage is required here, go ahead with no target"; NFR1 already forbids AI calls in this module)

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
