# Integration Test Instructions — B4 recommend route and AI provider layer

Strategy: Standard. Integration here means the boundaries between this work's modules and the two outside services. All automated boundary tests run in Node with `node:test`; none runs in a browser or a DOM emulator.

## Boundaries and the tests that cover them

| Boundary | Covered by (automated, in `npm test`) | Runs in |
|---|---|---|
| Route body reading to service | `readLimited.test.ts` (9): limit, exact limit, one byte over, lying or missing `Content-Length`, abort | Node |
| Service to B3 (`lib/recommend.ts`), B6 (`lib/explanationGuard.ts`) and the catalogue | `recommendService.test.ts` (26): products and order equal B3's output, never depend on the provider; the template-sentence test in `recommendWhy.test.ts` runs every real catalogue product against every concern | Node |
| Service to providers (order, deadline, abort, cap, kill switch, cache) | `recommendService.test.ts` with fake providers and a fake clock | Node |
| Adapters to the HTTP APIs | `llmProviders.test.ts` (13): the request a fake `fetch` receives (URL, headers, key placement, JSON mode, token cap, reasoning setting, temperature 0.2) and every failure kind | Node |
| `createRecommendDeps` wiring (the route's real dependency set) | `recommendService.test.ts`: "createRecommendDeps wires Gemini then Groq from the environment and a fake fetch" | Node |
| Browser client to route | `recommendClient.test.ts` (5): body, tier `all`, 200, 400 `invalid_analysis`, 500 and network errors, with a fake `fetch` | Node (not a browser) |
| Client components to the server-only layer | `recommendSecurity.test.ts` (import-graph walker) | Node |

The route file `app/api/recommend/route.ts` (23 lines) and the page `app/recommendations/page.tsx` have no automated test of their own (team rule: pages and route handlers are tested by hand). The page's rendering of the retake-photo message and the retry state has therefore not been exercised in any browser engine or DOM emulator; check it by hand (see "Manual page check").

## Run the automated boundary tests

```bash
node scripts/run-tests.mjs __tests__/readLimited.test.ts __tests__/recommendInput.test.ts __tests__/recommendWhy.test.ts __tests__/llmConfigBudgetCache.test.ts __tests__/llmProviders.test.ts __tests__/recommendService.test.ts __tests__/recommendClient.test.ts __tests__/recommendSecurity.test.ts __tests__/recommendations.test.ts
npm test
```

Expected: the first command passes all of its files; `npm test` reports 229 pass, 0 fail, 0 skipped. No key, network or real waiting is needed.

## Test data and environment

- Fixtures live in the tests; the real `data/catalogue.json` is read inside the template and the T4-style tests only, never inside a module under test.
- Shared fakes: `__tests__/recommendFakes.ts` (fake `fetch`, fake clock with an automatic timer, fake providers).
- Coverage: no figure is measured (team waived the 80% floor; the project has no coverage tool).

## Manual page check (needs a browser; no key needed)

1. `npm run build && npm run start`, open `/upload`, complete a photo flow (or save a mock analysis in the browser storage the page reads), open `/recommendations`.
2. Unset or empty keys: the page should show products with template sentences (the route answers 200 with `LLM_DISABLED=1` or no keys).
3. To see the `invalid_analysis` path, save an analysis with an unknown `skin_type` and reload `/recommendations`: expect the retake-photo message and a link to `/upload`, and no retry button. (The wording in the page is "We could not use this skin analysis. Please retake your photo to get products.", slightly different from the NFR Design wording; both say retake the photo.)
4. Stop the server mid-load for the generic error: expect the existing error state with a retry button.
5. A step with no safe product should read "No safe product found for this step".

Record the browser used (this is a real-browser check only when it runs in an actual browser engine).

## Manual live check (owner's keys; run only with the owner's go-ahead)

Purpose: confirm what the design could only take from the providers' public documentation. This writes nothing to the repository and must never print a key.

Prerequisites: `.env.local` holds `GEMINI_API_KEY` and `GROQ_API_KEY` (and nothing else is required). Confirm the Google AI Studio monthly spend cap and the prepaid balance first (NFR5.7).

Procedure:

1. Start the app: `npm run dev` (or `npm run build && npm run start`). Keys stay in `.env.local`; do not `echo` them, do not paste them into a terminal history, do not run the app with `LLM_*` variables you have not read.
2. Make one request that reaches Gemini only (Groq is tried only if Gemini fails). Use a fixed analysis body saved in a file outside the repository, for example `skin_type: oily`, one `acne` concern, `budget_tier` absent:

   ```bash
   curl -sS -X POST http://localhost:3000/api/recommend -H 'content-type: application/json' --data @/path/to/analysis-body.json
   ```

   Expect 200 and a `why` sentence per product that is not the template wording (the template sentences name the first two key ingredients and the main concern; an AI sentence reads differently). The server's log line should say `"source":"gemini","outcome":"ok"`.
3. Make one request that reaches Groq only: temporarily start the app with `GEMINI_API_KEY` empty (an empty key switches that provider off) or with `GEMINI_MODEL` set to a name that does not exist; expect the log lines `gemini` + `error` then `groq` + `ok`. Restore the settings afterwards.
4. Confirm each of these and write the result in the table below:

| Check | How | Expected |
|---|---|---|
| Gemini model name | The step 2 call answers 200 from `gemini` with the default model | `gemini-3.8-flash` accepted (an unknown name is a 4xx and a `gemini`/`error` log line) |
| Groq model name | The step 3 call answers from `groq` with the default model | `qwen/qwen3.8-27b` accepted |
| JSON-mode wording | Groq returns a parseable object, not a 400 about the word "JSON" | Accepted: the prompt names JSON and the request sets `response_format: json_object` |
| Reasoning fields | Neither provider returns a 400 for `thinkingConfig.thinkingLevel: "minimal"` (Gemini) or `reasoning_effort: "none"` with `reasoning_format: "hidden"` (Groq) | Accepted |
| Temperature | Neither provider rejects `temperature: 0.2` | Accepted |
| Reasoning-token count | Read the usage data of one real answer from each provider (Gemini `usageMetadata.thoughtsTokenCount`; Groq `usage` / completion details), using a direct call from a scratch script that reads the key from the environment and prints only the usage numbers | Reasoning plus visible tokens fit inside the 600 cap, with room for about 400 visible tokens; if not, raise `LLM_MAX_OUTPUT_TOKENS` (200 to 1200) without a code change |
| No truncation | Neither call is logged `truncated` | none |

5. Cache check (optional): repeat step 2 with the same body; expect a log line with source `cache`, outcome `cache`, and no new provider call.

Never copy a key, a request header or a provider response body into the repository, the audit log or this record. Record only the pass/fail and the token numbers.

| Live check result | Value | Date | By |
|---|---|---|---|
| Gemini model accepted | not run | | |
| Groq model accepted | not run | | |
| JSON mode / reasoning / temperature accepted | not run | | |
| Reasoning-token count (Gemini / Groq) | not run | | |
