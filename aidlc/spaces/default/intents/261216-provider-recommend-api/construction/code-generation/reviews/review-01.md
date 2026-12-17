## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-17 (the brief had no `Date for this review:` line; this is the session date)
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | __tests__/recommendService.test.ts > cache tests ("a complete AI answer is served from the cache next time", "equal analyses written in a different order share one cache entry") | The nfr-design review point R-05 asked for a test that a changed summary gives a different cache key, so one user's AI sentences cannot be served to another. The tests only vary tier, skin type and concern order. If the summary (or zones) were dropped from the key built in `lib/recommendService.ts` (`makeCacheKey(JSON.stringify(analysis), ...)`), no test would fail. | Add a service-level test: the same analysis with a different `summary`, and one with different `zones`, must each miss the cache and call the provider again. | New |
| R-02 | Minor | app/recommendations/page.tsx > catch branch that sets `invalid_analysis`; __tests__/recommendClient.test.ts | FR8.2 (a 400 `invalid_analysis` shows the retake-photo message and no retry button; 5xx and network errors keep retry) is only tested up to `RecommendError.code`. The decision `error.code === 'invalid_analysis'` and the two page states are inline in the page, and no test would fail if they were removed. The team does not test pages, but this is a requirement-level behaviour. | Move the error-to-status decision into a small pure function in `lib/recommendations.ts` and test it (400 `invalid_analysis` gives the refused state; 400 with another code, 500 and status 0 give the retry state). The alternative is a source-text assertion in `recommendationsPage.test.ts`, like that file's existing checks. | New |
| R-03 | Minor | lib/recommendService.ts > `handleRecommend` and app/api/recommend/route.ts > abort timer | When the 4.5 s abort timer cuts a stalled body read, `readLimited` returns `aborted`. `handleRecommend` maps everything except `too_large` to `invalid_json` (400) with no log line. A slow client is told its JSON is invalid. Nothing documents this choice, and FR1.3 lists no timeout code. | Record in the code summary that a stalled upload answers `invalid_json` (400) as a deliberate choice, or add a fitting status such as 408. A test for the `aborted` case is also missing. | New |
| R-04 | Minor | lib/recommendWhy.ts > `countEndings` | The ending count looks only for `.`, `!` or `?` followed by whitespace or the end. An ending followed by a closing quote or bracket, for example `Nice." Next." Third.`, is not counted, so a sentence with three or more endings can pass the two-ending rule. The length cap of 300 characters still bounds it, and the risk is low. | Allow optional closing quotes or brackets after the mark in the pattern, and add a test case. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261216-provider-recommend-api/construction/code-generation/code-summary.md > Tests (Red run) | The summary admits the plan Step 4 red run was not kept. The test-first claim for the pure rules code therefore cannot be checked by a reader. This is a process gap only. The final suite shows no always-passing tests, and the checks that need `.env.example` and the route ran. | Nothing blocks. Keep the failing output when this practice is repeated. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npm test` (run by me) | 227 tests, 227 pass, 0 fail, 0 skipped | Matches the claim in code-summary.md. The two skip-guarded security tests ran, because `.env.example` and the route exist. |
| `npm run lint` (run by me) | 0 errors, 12 warnings, all in files outside this work (for example `app/upload/page.tsx`) | Matches the summary. |
| `npm run build` | Not run by me | I relied on the summary's claim. This is not a finding. |
| `git diff` of existing files | `.gitignore` gains `!.env.example` only. `README.md` gains one paragraph. `SPEC.md` changes only the §11 row and adds one §15 row, so §8 is untouched. `page.tsx` and `lib/recommendations.ts` show only the planned changes (client wrapper, `invalid_analysis` state, `outside_budget`, A3 empty-step text). | No unintended changes. The A3 wording change is approved in the security amendments. |

### What I checked

- **FR1 to FR9 and NFR1 to NFR8.**
  - Input, response shape, error codes and fixed messages, the 32 KB limit counted on real bytes (`readLimited`), concern, zone and summary cleaning, and the cache key (an HMAC over the cleaned and sorted analysis, plus tier) all match requirements.md.
  - Tests that would fail without the code: per-product `why` and `outside_budget` (service), provider order and limits `[2500, 1500]` (hanging providers), Groq skipped under 500 ms (`[1500]`, `[2500, 500]`), the cap running out between providers, the kill switch, cache before kill switch, HMAC, the `.env.example` names, and the exact set of log fields.
  - FR8.2 and the cache's use of summary and zones are the two weak spots (findings 1 and 2).
- **Security.**
  - Only `lib/llm/config.ts` reads `process.env` (grep, plus a test).
  - Keys sit in the `x-goog-api-key` and `Authorization` headers; the URLs hold only the model name.
  - Adapters return one of six fixed kinds and never raw error text; a test covers an echoed key.
  - The only logging call is `consoleLog(JSON.stringify(line))` on closed unions. Other `console` calls are in `app/upload/page.tsx`, outside this work.
  - There is no IP or header reading (static test, also over the route).
  - The static client-import test follows relative, `@/`, re-export and dynamic imports, and its walker is checked against a vacuous pass.
  - `lib/recommendClient.ts` imports only the type from `recommendations.ts`.
  - The summary is wrapped in `<untrusted_summary>` and any tag in it is stripped.
- **Flow order.**
  - Order in `recommend()`: validate, B3 choice (`candidates` without a tier, `pickByStep` with it), cache, kill switch or no key, then the provider loop with a deadline from `startedAt`, then template.
  - The route reads the clock first.
  - The budget is taken only just before a real call.
  - Only a complete answer, with every chosen product served an AI sentence, is cached. A mixed or template-only answer is never cached (tests).
  - Provider choice cannot change `chosen`, since it is computed before any provider call (test "which products come back never depends on the provider").
- **Sentence checks.**
  - The 300-character cap, endings with `0.3%` handled, the B6 guard, other-product names (own name removed first) and brands (capital-letter rule), whole-word claim words with "treatment" passing, and a template sentence that passes every check for every product and concern are all present and tested.
  - The one gap is the quote or bracket case in finding 4.
- **Scope.** There is no analytics code, no disk or database write of a photo or analysis, and no new dependency. The A4 log and the A2 in-memory rules are honoured. `lib/mockRecommend.ts` and its test are removed, and `RecommendAnalysis` has moved to `lib/recommendations.ts`.
- **Carried points.** R-02 (600 tokens, tunable 200 to 1200, `truncated` as a failure), R-03, R-04, R-06 (clock read first, abort signal on the body), R-07 (the attempt line carries `timeout`, `error` or `truncated`), R-08, R-09 and R-10 (the prompt names JSON) are visibly implemented. R-05 is implemented in code, but its test is missing (finding 1).
- **Open item (not a finding).** The live call to each provider has not run. The model names `gemini-3.8-flash` and `qwen/qwen3.8-27b`, the `reasoning_effort` field and temperature 0.2 are unconfirmed until the owner's keys are set. An unknown field or model fails safely to the template.

### Summary

The build matches the requirements and the carried design decisions. No Critical or Major issue was found, and the security and flow-order properties are backed by tests that would fail without them. Five Minor points remain, mainly two missing tests (a changed summary missing the cache, and the FR8.2 page state); none blocks the stage.
