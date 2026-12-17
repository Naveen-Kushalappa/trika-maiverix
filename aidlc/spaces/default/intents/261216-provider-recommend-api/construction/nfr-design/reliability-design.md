# Reliability Design — B4 recommend route and AI provider layer

Sources: `reliability-requirements.md` (NFR4.x) and the module map.

## Failure kinds and what happens

Each adapter returns either a result or one of six fixed errors. The service treats all errors alike: move to the next option. (NFR4.1)

| Error | Cause | Result |
|---|---|---|
| `no_key` | key missing or empty | provider skipped, no call, nothing counted |
| `timeout` | the call's own limit or the route deadline | aborted, next provider |
| `http_error` | any non-success status, or a network failure | next provider |
| `bad_json` | the body is not JSON, or the model text is not the expected object | next provider |
| `truncated` | finish reason `MAX_TOKENS` (Gemini) or `length` (Groq) | next provider (NFR4.6) |
| `refused` | blocked or empty answer (for example a safety stop) | next provider |

An unknown model name is an `http_error` (a 4xx status) and takes the same path.

## Partial answers (NFR4.2)

When a provider's answer parses, the service checks each product's sentence on its own. Sentences that pass are used. Sentences that fail a check, or are missing, get the template sentence. This does not trigger another provider call. If no sentence at all is valid, the whole answer counts as `bad_json` for that provider and the next one is tried. Such a mixed answer is used for the response but not cached (NFR5.12).

## The template sentence

Built by `lib/recommendWhy.ts` from data only: the product's first two key ingredients written with spaces, a phrase for the user's main concern from an exhaustive table keyed by the nine concern types, and the step. With no concern it says that the product is a gentle step for the user's skin type. A test runs every catalogue product against every concern and checks each template sentence passes the B6 guard and the safety checks (NFR4.1).

## Top-level safety net

The service wraps everything after body reading in one `try`; an exception answers 500 `internal_error` with a fixed message and logs the summary line with source `none` and outcome `error`. (NFR4.3)

## The page (NFR4.5)

- The client wrapper throws a `RecommendError` with `status` and `code`. For `code === 'invalid_analysis'` the page shows "We could not read your skin analysis. Please retake your photo." with a link to `/upload` and no retry button. Any other error shows the existing error and retry state.
- The empty-step note constant becomes "No safe product found for this step" (amendment A3). The page's tier label for out-of-band products follows the response's `outside_budget` flag instead of its own tier comparison.
- The page tests use a fake `fetch` through the wrapper's `fetchImpl` argument.
