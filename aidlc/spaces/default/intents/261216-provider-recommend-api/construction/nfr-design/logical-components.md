# Logical Components — B4 recommend route and AI provider layer

Sources: the NFR Requirements documents, the approved `requirements.md`, and the existing B2, B3 and B6 modules. This is the map of the code to be written. Every item is a plain TypeScript module in `lib/` (no React or Next.js imports) except the thin route file and the page. There is no deployed infrastructure of its own: the route runs wherever the Next.js app runs.

## Modules

| Module | Role | Depends on | Server only |
|---|---|---|---|
| `app/api/recommend/route.ts` | Thin wrapper: reads the body with the size limit, calls the service with the real environment, `fetch` and clock, turns the result into a `Response`. No logic of its own. | `lib/recommendService.ts`, `lib/readLimited.ts` | yes |
| `lib/readLimited.ts` | Reads a request stream up to 32 KB, stopping at the limit. | none | yes |
| `lib/recommendService.ts` | The whole flow (below). Takes its dependencies as an argument: providers, clock, timer, logger, catalogue, cache, budget. | the modules below, B3 (`lib/recommend.ts`), B6 (`lib/explanationGuard.ts`) | yes |
| `lib/recommendInput.ts` | Validates and cleans the body (FR2): skin type, concerns, flags, summary, zones, tier. | `lib/catalogue.ts` | yes |
| `lib/recommendWhy.ts` | Builds the prompt, parses the answer, runs the sentence checks and builds the template sentences. | `lib/explanationGuard.ts`, `lib/catalogue.ts` | yes |
| `lib/llm/types.ts` | The provider interface and the result and error types. | none | yes |
| `lib/llm/gemini.ts`, `lib/llm/groq.ts` | The two adapters: build the HTTP request, read the HTTP answer. Plain `fetch`. | `lib/llm/types.ts` | yes |
| `lib/llm/config.ts` | Reads the environment once into a typed config: keys, models, token cap, daily cap, kill switch. The only place that reads the keys. | none | yes |
| `lib/llm/budget.ts` | The daily call counter with its UTC day, and the kill switch check. | a clock | yes |
| `lib/llm/cache.ts` | The bounded in-memory cache of sentences. | `node:crypto`, a clock | yes |
| `lib/recommendClient.ts` | The page's `fetch` wrapper and its typed error. Imports nothing from the server modules. | `lib/recommendations.ts` | no (browser) |
| `app/recommendations/page.tsx` | Existing page: uses the client wrapper, handles `invalid_analysis`, shows the new empty-step note. | `lib/recommendClient.ts`, `lib/recommendations.ts` | no |

## The flow in `recommendService`

1. Take the already-read body text. Parse JSON, validate and clean it (`recommendInput`). A failure returns the matching error.
2. Choose the products: `candidates(analysis, catalogue)` then `pickByStep(..., { budgetTier })` (B3). Nothing here uses an AI.
3. Cache: build the key and look up the sentences. A hit applies them and goes to step 7; the source is `cache`.
4. If the kill switch is on or the daily cap is reached, use template sentences (source `template`, outcome `disabled` or `capped`) and go to step 7.
5. Otherwise try Gemini, then Groq, each within the deadline (see the performance design). A provider answer is parsed and each sentence is checked; sentences that fail a check get the template sentence.
6. A provider answer that cannot be read, was cut off, or has no valid sentence counts as that provider failing and the next one is tried. If both fail, all sentences come from the template.
7. Build `{ products: [...] }` with `why` and `outside_budget`, log the summary line, and return it.
8. Cache the sentences only when every chosen product has an accepted AI sentence (the answer is "complete"). A mix of AI and template sentences is not cached.

## Failure domains

- A provider failing, slow, over the cap or switched off never fails the request: the template covers it.
- The only way to a 500 is a bug inside the route itself, caught at the top of the service and answered with a fixed message.
- The cache and counter are per process. A restart empties both, which only costs one more AI call.

## Dependencies on the outside

Two HTTPS services (Gemini and Groq), reached with `fetch`. No database, no file, no queue.
