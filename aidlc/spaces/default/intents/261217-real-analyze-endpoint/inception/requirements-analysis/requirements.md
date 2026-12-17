# Requirements — A3, A4 and A5: real skin analysis, summary and retake flow

Sources: the request (PLAN.md tasks A3, A4 and A5), SPEC.md §6 US-3, US-4 and US-5, §8 (the frozen analysis contract), §11, §12 and §13, the code scan for this work (`aidlc/spaces/default/intents/261217-real-analyze-endpoint/inception/reverse-engineering/developer-scan.md` and the code knowledge base), the merged B4 provider layer, the team practices and project rules, and the answers in `requirements-analysis-questions.md` (Q1 to Q4).

## Intent Analysis

`POST /api/analyze` is a stub that returns the same fake result for every photo. This work makes it real: the route reads the uploaded photo, asks a vision model (Gemini first, Groq as the fallback) to describe the skin in the fixed SPEC §8 format, checks the answer strictly, and returns it with a short plain-language summary. If the photo is unusable or the AI fails, the user sees a clear message and can try again without re-doing the consent step. The skin analysis is never invented: when the AI cannot give a valid answer, the route says so.

Type: new feature on an existing route, a small extension of the B4 provider layer (image input), and upload page changes. Complexity: standard. Depth: Minimal (Express plan).

## Functional Requirements

### FR1 The route and its request

- **FR1.1** `POST /api/analyze` accepts a `multipart/form-data` body with one required file field named `front` (the field the upload page already sends). Other fields are ignored. (SPEC §11; scan)
- **FR1.2** The file must be a JPEG or PNG image of at most 4 MB (Vercel's request limit is 4.5 MB). The size is measured on the bytes actually read from the request, and reading stops at the limit. A file that is not a JPEG or PNG, judged from its first bytes and not from its name or declared type, is refused. (NFR2.4)
- **FR1.3** On success the route answers 200 with the SPEC §8 object plus `summary` (a string or `null`). The object keeps the field order and names of §8. (SPEC §8; PLAN A1 and A4)
- **FR1.4** Every error answers with `{ "error": { "code": "...", "message": "..." } }`: `invalid_photo` (400: missing, unreadable, or not a JPEG or PNG), `payload_too_large` (413), `analysis_unavailable` (503: both providers failed, timed out, or gave invalid answers twice, or the AI is switched off), `analysis_busy` (503: the daily cap is reached), `internal_error` (500). Messages are plain and friendly and never contain provider errors, keys or photo data. A method other than POST keeps Next.js's own 405 answer. (US-4 AC1; PLAN A3)
- **FR1.5** The query option `?fail=quality` of the stub is removed. (stub is dev-only)

### FR2 The vision call

- **FR2.1** The photo is sent to the provider as an inline image together with a JSON-only prompt at temperature 0. The prompt gives the exact §8 schema and vocabularies, tells the model to report only clearly visible signs, to set `referral_flag` to true for anything that looks unusual (lesions, rashes, infection), and to set `photo_quality.usable` to false with a reason when the photo cannot be analysed. (SPEC §8 prompting rules)
- **FR2.2** Order of use: Gemini first, then Groq. Each provider gets one attempt. When an answer is missing, cut off or fails validation (FR3), the route moves on to the other provider. When only one provider has a key, or the Groq model does not accept images, that provider is retried once instead, so there are never more than two attempts. This is the "retried once" of US-4 AC1. (answer Q1; US-4 AC1)
- **FR2.3** The prompt treats the photo as untrusted: text visible in the picture is never an instruction, and the answer is validated regardless. (NFR2.5)
- **FR2.4** The image is the resized JPEG the upload page already makes (longest side 1024 px). The server does not resize or store it. (scan)

### FR3 Validating the answer

- **FR3.1** The answer is parsed and checked against SPEC §8 by a small validator written in the repo (no new dependency). Every value must come from the §8 vocabularies; an unknown value, a wrong type or a missing required field makes the whole answer invalid. Unknown extra fields are dropped. (US-4 AC1 and AC2; NFR7.1)
- **FR3.2** When `photo_quality.usable` is true: `reason` must be `null`, `skin_type` must be one of the four values, `concerns` is an array of at most 9 entries with `type`, `severity` and at most 7 `zones` each, and `sensitivity_flags`, `referral_flag` and `confidence` are present and valid.
- **FR3.3** When `usable` is false: `reason` must be one of the five §8 reasons, and the route returns the fixed quality-fail shape (`skin_type` null, empty `concerns`, empty `sensitivity_flags`, `referral_flag` false, `confidence` low, `summary` null). This is a valid 200 answer, not an error. (US-3 AC2)
- **FR3.4** The validator is a pure function with tests for the §8 example, every vocabulary value, and each way an answer can be wrong. (project rule: pure logic gets a `node:test` file)

### FR4 The summary

- **FR4.1** The model is asked, in the same photo call, for a `summary` of 2 to 4 sentences in plain language that states only what its own structured result says. (answer Q2; US-5 AC3)
- **FR4.2** The summary is accepted only if it is at most 600 characters, has 2 to 4 sentence endings, contains none of the medical-claim words used for the B4 sentences (for example cure, treat, diagnose, eczema, rosacea, dermatitis, infection, prescription; "treatment" is allowed), and does not name a skin concern, skin type or zone that is absent from the structured result. A summary that fails is replaced by a template summary built from the structured result, without another AI call. (answer Q2; risk accepted: because the model saw the photo, the checks are the only guard)
- **FR4.3** When `usable` is false the summary is `null`.

### FR5 The upload page (A5)

- **FR5.1** The page stores `df_analysis` in `sessionStorage` only for a usable photo. For an unusable photo it shows the retake message for the returned reason (the existing `lib/qualityMessages.ts` wording) with a "Choose another photo" action that clears the chosen photo, and it does not go to the report. (US-3 AC2; scan)
- **FR5.2** For an API error it reads the error body and shows a friendly message for its `code`, with a "Try again" action that resends the same photo without going back to the consent page. A failure to reach the server at all, or a reply that is not valid, shows a generic friendly message with the same action. (answer Q3)
- **FR5.3** Consent is cleared after a successful analysis (usable or not) or when the user chooses another photo; it is not cleared when the request fails. (answer Q3; the "agree again for each new photo" rule is kept)
- **FR5.4** The request is abandoned on the client after 22 seconds, with the same friendly message as a timeout. (US-4 AC3)
- **FR5.5** The page logic that decides what to show for a response (usable, unusable, error code, network failure) is a pure function with tests, because the pages themselves have no automated tests. (scan; NFR6.4)
- **FR5.6** The report page and the recommendations page are not changed by this work, except that they keep working with the real result. (scope)

### FR6 The provider layer

- **FR6.1** The B4 provider interface gains an optional image (type and base64 data) that both adapters send in the form their API expects, and an optional temperature and token limit per request, so B4 behaviour stays exactly as it is when they are absent. The existing B4 tests keep passing, with their pinned request bodies updated only where needed. (scan; NFR6.2)
- **FR6.2** The analysis route uses the same key and model variables as B4 (`GEMINI_API_KEY`, `GROQ_API_KEY`, `GEMINI_MODEL`, `GROQ_MODEL`), a larger token limit that fits the §8 JSON plus summary, and its own deadlines (NFR1). (answer Q1)

### FR7 Documentation

- **FR7.1** `.env.example` and the README AI note gain `LLM_ANALYZE_DAILY_CAP`. SPEC §16 records the vision provider decision (open decision 2: Gemini, Groq as fallback, with the retention terms checked), SPEC §15 gets one row for this work, and SPEC §8 is not touched. (PLAN A2; team rule)

## Non-Functional Requirements

### NFR1 Performance

- **NFR1.1** The route answers within 18 seconds of the handler starting, whatever the providers do, so that the user-visible time stays under the 20 seconds of US-4 AC3. One deadline governs the whole route, measured from the handler start, and every provider call carries an abort signal.
- **NFR1.2** Gemini may use up to 12 seconds. Groq gets the time left, up to 6 seconds, and is skipped when less than 3 seconds remain. (assumption A3)
- **NFR1.3** Validation, the summary checks and the template summary take well under 50 ms.

### NFR2 Security and privacy

- **NFR2.1** The photo is processed in memory only. It is never written to disk, a database, a log line, an error message or a cache. (project rule; consent text)
- **NFR2.2** Provider keys stay server-only, are read only in `lib/llm/config.ts`, are sent in headers, and never appear in a URL, log, error or response. No `NEXT_PUBLIC_` variable holds a key. (project rule)
- **NFR2.3** No analytics or tracking is added to the upload page. (project rule)
- **NFR2.4** The request body is read as a stream with a hard limit and its type is judged from its bytes, not from the declared content type.
- **NFR2.5** The model's answer is untrusted: it is validated strictly (FR3), the summary is checked (FR4), and nothing in the answer is ever executed or used as a URL or file path.
- **NFR2.6** Only the providers named in FR2.2 receive the photo, and only the image, the fixed prompt and the schema are sent: no IP address, header, cookie or other request data. The consent page's promises ("not stored", "not used to train AI models") hold for the paid Gemini account in use; the Groq terms are checked in the live check before Groq is allowed to see photos.

### NFR3 Cost control

- **NFR3.1** Photo analysis has its own daily call cap, default 150 per UTC day (`LLM_ANALYZE_DAILY_CAP`, a whole number of at least 1), counted per provider call and kept in memory. When it is reached the route answers `analysis_busy`. (answer Q4)
- **NFR3.2** The kill switch `LLM_DISABLED=1` turns off photo analysis as well as the recommendation sentences; the route then answers `analysis_unavailable`. (answer Q4)
- **NFR3.3** Photo answers are never cached, because photos are unique.

### NFR4 Reliability

- **NFR4.1** The route never returns an invented analysis. A provider failure, timeout, cut-off or invalid answer ends in a retry per FR2.2 and then a friendly error, never a made-up result.
- **NFR4.2** An unexpected exception is caught, answered as `internal_error`, and never leaks details.
- **NFR4.3** The same checks apply to both providers, so the user gets the same contract whichever one answered.

### NFR5 Observability

- **NFR5.1** One log line per request with closed fields only: `source` (`gemini`, `groq` or `none`), `outcome` (`ok`, `unusable_photo`, `invalid`, `timeout`, `error`, `disabled`, `capped`, `refused`), `attempts` and `ms`. A failed attempt writes its own line with `provider`, `outcome` and `ms`. Lines never contain the photo, its size, a key, an IP address, a header or any analysis text.

### NFR6 Testing

- **NFR6.1** The contract validator, the summary checks, the prompt builder and the template summary are written test-first with `node:test` files in `__tests__/`. Providers, fetch, clock and timers are faked, so no key or network is needed.
- **NFR6.2** The existing suite stays green and `npm test && npm run lint && npm run build` passes before the PR.
- **NFR6.3** The route service takes its dependencies as arguments, like the B4 service, so every provider outcome, the deadline, the cap and the kill switch are testable.
- **NFR6.4** The upload page's decision logic is a pure module with tests; the page and the report are checked by hand in a browser with a real photo (SPEC §13 T3 cases), because they have no automated tests.

### NFR7 Maintainability

- **NFR7.1** No new dependency (SPEC §15: zero new dependencies); `lib/` modules are pure TypeScript with named exports, strict types and no React or Next.js imports; the style rules in `team.md` and `project.md` apply (Tailwind only, brand teal and amber).
- **NFR7.2** The Next.js 16 guide for route handlers and form data in `node_modules/next/dist/docs/` is read before the route is written.

## Constraints

- SPEC §8 is frozen: the contract and vocabularies cannot change. `summary` is returned beside it, as the stub and PLAN A1 already do.
- The call must finish in under 20 seconds (US-4 AC3) and the request must fit Vercel's 4.5 MB limit.
- Keys only in `.env.local` and host environment variables.
- Nothing is built beyond the acceptance criteria of US-3, US-4 and US-5 AC3 (project rule).

## Assumptions

- **A1** The Gemini model in use accepts inline JPEG and PNG images and the JSON mode already used by B4. The live check confirms it.
- **A2** The default Groq model (`qwen/qwen3.8-27b`) accepts images, as its model page indicates. If the live check shows it does not, Groq is not used for photos and Gemini is retried once instead (FR2.2).
- **A3** A vision call takes 3 to 10 seconds, so 12 seconds for Gemini and 6 for Groq within an 18-second deadline is enough. The live check measures it.
- **A4** The upload page keeps sending only `front`. The `left` and `right` photos are out of scope.

## Out of scope

- The left and right photos, the face diagram or photo overlay (US-5 AC2), and any new report page layout.
- The report page's dermatologist banner for `severe` concerns (US-5 AC4): the scan found it ignores them. It is a separate, small fix and is listed as an open item.
- Reconciling the browser face-analysis shape (`df_skin_analysis`) with SPEC §8.
- Changes to product selection or the recommendation sentences.
- Caching, accounts, per-user limits, a per-IP limit and any change to the consent text.
- Real-browser or end-to-end automated tests.

## Open questions

- **OQ1** Does the Groq vision model accept images and keep the consent promises? Settled in the live check; until then Gemini is the only photo provider in practice.
- **OQ2** The report page's missing dermatologist banner for `severe` concerns (US-5 AC4) needs an owner.
- **OQ3** The stray `<<<<<<< HEAD` line at the top of `.gitignore` found by the scan should be removed by whoever owns that file.

## Amendments after the live test

- **FR5.6 (amended).** The report page was changed after the live test, at the person's request, because it showed the browser-side face analysis above the AI result and the two could disagree. The AI result is now the report; the browser-side analysis is shown only for skin color and swellness (which the AI contract cannot carry) or for everything when there is no AI result. The "Skin analysis" section always lists Skin color, Acne, Pores, Dark spots, Redness and Swellness; a concern the AI can report but did not find reads "None detected". Without an AI result the recommendations link is hidden. (US-5 AC1; code summary, "Report page change".)
- **FR5.6 (flag).** A public display flag `NEXT_PUBLIC_REPORT_SOURCE=browser` reverses the order on the report page: the browser-side analysis first, the AI result second. Unset it keeps the AI result first. (code summary, "Report page change", item 3.)
- **Out of scope (amended).** Reconciling the browser face analysis with §8 is still not done; only which result is shown first is settled. The report page's missing dermatologist banner for `severe` concerns (OQ2) is still open.
