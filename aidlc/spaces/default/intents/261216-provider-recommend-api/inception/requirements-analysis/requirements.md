# Requirements — B4 recommend route and AI provider layer

Sources: the request for B4 (PLAN.md task B4, owner Mahantha), SPEC.md §6 US-6, §8, §10, §11, §12 and §13 (T4, T5, T8), the code knowledge base for this repo (`business-overview`, `architecture` and `code-structure` under `aidlc/spaces/default/codekb/trika-maiverix/`) and the scan notes for this work, the merged B2, B3, B5 and B6 code, the team practices and project rules, and the answers in `requirements-analysis-questions.md` (Q1 to Q7), plus the decisions made on the first review of these requirements (drop the per-IP limit; leave images out of the provider interface).

## Intent Analysis

After B3 the app can pick products deterministically, but the recommendations page still runs on a fixed mock. B4 makes it real. A server route takes the user's analysis and budget, picks the products with the tested B3 functions, then asks an AI model to write one or two friendly sentences about why each chosen product suits the user. The AI never chooses, adds or removes products (US-6 AC3). If the AI is slow, wrong or down, the user still gets the same products with plain template sentences.

The AI access is built as one small server-only provider layer (Gemini first, Groq as the fallback) so that Naveen's analysis routes (A3 and A4) can reuse it; they add image support to it when they need it. Two goals run through every requirement: the user's data goes to a third party as little as possible, and the AI can never cost more than the team intends.

Type: new feature, one API route, one reusable library layer, one page change. Complexity: standard. Depth: Standard.

## Functional Requirements

### FR1 The route and its contract

- **FR1.1** `POST /api/recommend` accepts a JSON body `{ analysis, budget_tier? }`. `budget_tier` is `budget`, `mid` or `premium`; an absent value or `all` means no tier. (SPEC §11; page behaviour)
- **FR1.2** On success it answers 200 with `{ products: [...] }`. Each product is the catalogue entry unchanged plus `why` (a string) and `outside_budget` (a boolean), in routine step order. The list can be empty. (SPEC §11; answer Q2)
- **FR1.3** Every error answers with `{ "error": { "code": "...", "message": "..." } }` and a fitting status: `invalid_json` (400), `invalid_analysis` (400), `invalid_budget_tier` (400), `payload_too_large` (413), `internal_error` (500). Messages are plain and never contain provider errors, keys or the user's data. A method other than POST keeps Next.js's own 405 answer. (SPEC §11)

### FR2 Validating the input

- **FR2.1** A body that is not valid JSON is refused (`invalid_json`). A body larger than 32 KB is refused (`payload_too_large`); the size is measured on the bytes actually read from the request, not only from the `Content-Length` header, and reading stops at the limit.
- **FR2.2** `analysis` must be an object whose `skin_type` is one of the four catalogue skin types; anything else (including `null`) is refused with `invalid_analysis`. (answer Q3)
- **FR2.3** `concerns` must be an array when present. An empty array is valid and gets a basic routine (cleanser, moisturiser, sunscreen). A concern whose type or severity is unknown is ignored, as B3 does, and at most 9 concerns are read. A `concerns` value that is not an array is refused. (answer Q3)
- **FR2.4** `sensitivity_flags` may be absent (treated as none); unknown flag values are ignored.
- **FR2.5** A `budget_tier` that is not `budget`, `mid`, `premium` or `all` is refused with `invalid_budget_tier`.
- **FR2.6** The free-text and list fields that go to a provider are cleaned before use: `summary` must be a string or `null`, and is cut to 500 characters; `zones` entries not among the SPEC §8 zone codes (`forehead`, `nose`, `left_cheek`, `right_cheek`, `chin`, `under_eyes`, `t_zone`) are dropped, at most 7 per concern. A wrong type for either is ignored, not an error. (review R-01)

### FR3 Choosing the products

- **FR3.1** Products are chosen only by the merged B3 functions, with the catalogue read on the server from `data/catalogue.json`. `candidates` runs without a tier and `pickByStep` receives the tier, so the empty-tier fallback works. (B3 FR3.5)
- **FR3.2** The same analysis and budget always give the same products in the same order. Only the `why` text can differ between calls. (project rule: deterministic, tested selection)
- **FR3.3** The AI cannot change which products are returned. It only supplies text for products already chosen. (US-6 AC3)
- **FR3.4** US-6 AC2 (3 to 6 products) and AC6 (sunscreen always) are met by the B3 functions, which return at most 5 products and always include a sunscreen when any safe one exists in the catalogue. The route adds nothing: if fewer than 3 products, or no sunscreen, survive the safety rules, it returns what exists, and the page shows its "no product" note for a missing step. This is accepted. (review R-07)

### FR4 The "why this suits you" sentences

- **FR4.1** One AI request per provider per route call, covering all chosen products at once, answered as strict JSON mapping each product's `id` (used as the key and nothing else) to its sentence. (cost, time)
- **FR4.2** The request carries only these fields: for each chosen product its `id` (as key), name, brand, step and key ingredients; and from the analysis the skin type, the concern names with severity and zones, the sensitivity flags and the (cleaned) summary text. It never carries the photo, the caller's IP address, request headers or any other field. The summary and zones are sent because you chose that on Q1, so that a sentence can refer to the user's area of concern. (answer Q1)
- **FR4.3** The summary text is treated as untrusted data: it is placed inside clearly marked delimiters with the instruction that nothing inside them is an instruction, and the answer is validated regardless (FR4.4). (review R-01)
- **FR4.4** Each returned sentence is accepted only if it is a string of at most 300 characters with at most two sentence endings (a `.`, `!` or `?` followed by a space or the end of the text) and it belongs to one of the chosen products. Extra IDs are ignored; a missing or rejected sentence is replaced by the template sentence. (US-6 AC5)
- **FR4.5** Each accepted sentence is checked three ways: with the B6 guard (`guardExplanation`) against its own product; against the names and brands of every other catalogue product (a mention is rejected); and against a short list of medical-claim words (for example cure, treat, diagnose, eczema, rosacea, dermatitis, infection, prescription). A sentence that fails any check is replaced by the template sentence for that product only; the product and the other sentences stay. A known limit is that an invented ingredient name that appears in no catalogue entry is not caught; the prompt restricts the model to the product's listed key ingredients and this limit is an accepted risk. (answer Q5; SPEC §13 T5; review R-03)
- **FR4.6** The template sentence is built without any AI from the product's own key ingredients and the user's main concern, and names only that product's own ingredients, so it always passes the checks.

### FR5 The provider layer

- **FR5.1** A server-only module in `lib/` offers one interface for generating JSON text from a prompt, with Gemini and Groq adapters using plain `fetch` and no new dependency. It handles text only; the analysis routes add image support when they need it. (request; review R-05)
- **FR5.2** Order of use: Gemini, then Groq, then the template sentences, one call each and no retry. The whole route has one deadline of 4.5 seconds from the moment the handler starts. Gemini may use up to 2.5 seconds; Groq gets the time left, up to 1.5 seconds, and is skipped when less than 0.5 seconds remain. Both calls carry an abort signal so that nothing is left running. The deadline starts when the handler starts, so a cold start of the host is outside the 5-second figure. (answer Q4; review R-02)
- **FR5.3** Keys and models come only from server environment variables: `GEMINI_API_KEY`, `GROQ_API_KEY`, `GEMINI_MODEL` (default `gemini-3.8-flash`) and `GROQ_MODEL` (default `qwen/qwen3.8-27b`). None has a `NEXT_PUBLIC_` prefix. A provider with no key is skipped without an error. (answer Q7; SPEC §12)
- **FR5.4** Requests ask for strict JSON output, with the model's extra "thinking" switched off or at its lowest setting and a hard cap on output tokens. (cost)
- **FR5.5** A `.env.example` lists the variable names (including the two limit variables in FR6) with empty placeholders and no values. The README's environment note names them.
- **FR5.6** Providers are passed into the logic as an argument, so tests use fake providers and need no key. (team testing practice)
- **FR5.7** A provider failure (timeout, error status, unknown model name, invalid JSON, refusal) moves on to the next option and is never shown to the user or put in a response.

### FR6 Cost protection

- **FR6.1** Daily cap: after a set number of provider calls in a UTC day (environment variable `LLM_DAILY_CALL_CAP`, default 300; an invalid or negative value means the default), all route calls use template sentences until the next UTC day. Only calls actually made to a provider are counted, and a refused request counts nothing. The counter is a single number with its day, so it cannot grow. (answer Q6; review R-04)
- **FR6.2** Kill switch: when `LLM_DISABLED` is set to `1`, no provider is called at all. (answer Q6)
- **FR6.3** The counter lives in the server process's memory and is a best-effort guard. The hard limits are the prepaid Gemini balance and the monthly spend cap set in Google AI Studio. Before any public demo the owner confirms that the spend cap and the prepaid balance are in place; this check is written in the README's environment note. (answer Q6; review R-04)
- **FR6.4** There is no per-IP rate limit: it cannot be relied on on a serverless host, and the controls above are what protect spend. (decision on review R-04)

### FR7 Privacy and logging

- **FR7.1** Nothing from a request is stored or logged: not the body, the analysis, the prompt, the AI answer, the IP address or any key. The only permitted log line has the provider name or `template`, the outcome class (ok, timeout, error) and the time taken, so that fallbacks can be counted without user data. (project rules; SPEC §12)
- **FR7.2** The photo never reaches this route, and no personal data beyond the fields in FR4.2 is sent to a provider.
- **FR7.3** Whether a sentence came from an AI or from the template is deliberately not shown to the page; it appears only in the log line of FR7.1. (review R-09)

### FR8 The recommendations page

- **FR8.1** The page gets its products from the real route through a small client function that posts `{ analysis, budget_tier }` (leaving out `budget_tier` for "all") and returns a typed error carrying the HTTP status for any non-2xx answer or network failure. The mock is no longer used by the page.
- **FR8.2** An `invalid_analysis` (400) answer shows a message that the analysis could not be read and sends the user back to retake the photo, with no retry button, because retrying cannot succeed. Other errors (5xx, network) keep the page's existing error and retry state. (review R-06)
- **FR8.3** The page's product type gains `outside_budget`, and the page's note for a product from another price band follows that flag in place of its own tier comparison. The "no product" note for an empty step stays as it is.
- **FR8.4** `lib/mockRecommend.ts` and its test are removed once nothing imports them; the `RecommendAnalysis` type they hold moves to a surviving module, and any page test that used the mock uses a fake `fetch` instead.

### FR9 Documentation

- **FR9.1** SPEC §11's response line gains `outside_budget`, and §15 gets this work's one-line entry. (answer Q2; team rule)

## Non-Functional Requirements

- **NFR1 Speed** The route answers within the 4.5-second deadline plus its final steps, so under 5 seconds from handler start, in every case including both providers hanging. A test with hanging fake providers and shortened deadlines proves this. Without the AI, product choice takes well under 100 ms. (SPEC §12: recommendations under 5 seconds)
- **NFR2 Secrets** Keys exist only in server code and server environment variables. No key appears in the browser bundle, in a response, in a log, in a test or in the repository. (SPEC §12; test T8; project rule)
- **NFR3 Privacy** Only the fields listed in FR4.2 leave the server, and only to the configured providers. Nothing is persisted. (SPEC §12; DPDP principles)
- **NFR4 Availability** When the input is valid, the route returns products even if every provider is unavailable, disabled or over the daily cap. (US-6)
- **NFR5 Spend** A route call makes at most one call to each provider (two in all), with a capped output size, and the limits in FR6 bound the total. Per-session cost is estimated in the provider decision note and is not a tested requirement. (review R-08)
- **NFR6 Tests first** The pure logic (validation and cleaning, prompt building, answer parsing and checks, the template sentence, the daily cap and kill switch, provider ordering and the deadline) has `node:test` cases written before the code, using fake providers and a fake `fetch`. The Next.js route file stays a thin wrapper around a tested function. (team practice; project rule: pure logic has a test file)
- **NFR7 Build health** `npm test && npm run lint && npm run build` pass and all existing tests stay green.
- **NFR8 Code style** Strict-mode TypeScript, named exports in `lib/`, no React or Next.js imports in `lib/`, the Next.js 16 guide in `node_modules/next/dist/docs/` read before writing the route, and the project's Tailwind and brand rules for any page change.

## Constraints

- The SPEC §8 analysis contract is frozen and is not changed. §11 changes only by adding `outside_budget`.
- The route handler itself has no automated test (team practice); its logic lives in `lib/`.
- Gemini billing is a ₹500 prepaid balance with auto-reload off and a ₹300 monthly cap; the build and tests use fake providers and need no key.
- Work is on `feat/B4-api-recommend`, cut from `main`, and reaches `main` by pull request.
- The project rule "never implement more than the user story's acceptance criteria" applies: cost protection is included because SPEC §12 and the owner's budget require it, and it is limited to the controls above.

## Assumptions

- **A1** The catalogue is read on the server from `data/catalogue.json` (bundled with the route) and is not loaded in the browser.
- **A2** The two key variables in the owner's `.env.local` are currently named with a `NEXT_PUBLIC_` prefix; the owner renames them to `GEMINI_API_KEY` and `GROQ_API_KEY` (same values). Until then the route has no keys and uses template sentences.
- **A3** `gemini-3.8-flash` (Google's model page) and `qwen/qwen3.8-27b` (the owner's Groq console) are valid model names today. An unknown name makes a provider fail, which falls to the next option (FR5.7), and either can be changed by environment variable.
- **A4** The host may run several server instances, so the in-memory daily counter is per instance (FR6.3).
- **A5** Both providers can be asked for JSON output; the exact request fields are settled in NFR Design.

## Out of Scope

- The analysis routes A3 and A4 (Naveen), image input to a provider, and any change to `/api/analyze`.
- A per-IP rate limit, caching, a database, user accounts, streaming responses and a shared counter store.
- Changing the product selection rules (B3) or the guard (B6).
- Reviewing the ingredient lists with the owners; deployment and the CI workflow file.

## Open Questions

- The two analysis shapes: the upload page also saves a MediaPipe result (`df_skin_analysis`) that this route does not read. Which shape `/api/analyze` finally returns is a team decision.
- Whether each AI provider offers a schema-enforced JSON mode for these models is checked in NFR Design.
- An invented ingredient name that appears in no catalogue entry passes the guard (FR4.5); the owners can decide later whether a stricter ingredient check is worth building.
