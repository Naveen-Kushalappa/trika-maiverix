# Developer Code Scan: filter warning

Intent: "if image filters were present in uploaded file show a warning and proceed with analysis". Breadth: focused. Depth: Minimal. Commit: 4bf67511bc93bdfc6990d33d2926ef1d89b40b4b. The scan only read files; no test, build or program was run.

## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply**:
  - app/api/analyze/
  - app/upload/
  - app/report/
  - lib/analyzeOutcome.ts
  - lib/analyzePrompt.ts
  - lib/analyzeService.ts
  - lib/analyzeSummary.ts
  - lib/analyzeUpload.ts
  - lib/contract.ts
  - lib/qualityMessages.ts
  - lib/reportRows.ts
  - lib/faceCheck.ts
  - lib/userEdits.ts
  - lib/recommendInput.ts
  - lib/llm/
  - __tests__/analyzeFakes.ts
  - __tests__/analyzeOutcome.test.ts
  - __tests__/analyzePrompt.test.ts
  - __tests__/analyzeService.test.ts
  - __tests__/analyzeSummary.test.ts
  - __tests__/contract.test.ts
  - __tests__/qualityMessages.test.ts
  - __tests__/reportRows.test.ts
- **Skimmed only**:
  - app/recommendations/
  - app/_components/
  - lib/recommendations.ts
  - lib/recommendClient.ts
  - lib/recommendService.ts
  - lib/recommendWhy.ts
  - lib/recommend.ts
  - lib/readLimited.ts
  - lib/routine.ts
  - lib/pages.ts
  - __tests__/layout.test.ts
  - __tests__/recommendSecurity.test.ts
  - __tests__/recommendations.test.ts
  - __tests__/pages.test.ts
  - next.config.ts
  - package.json
  - .env.example
  - .gitignore
  - SPEC.md
  - PLAN.md
  - README.md
- **Left out**:
  - node_modules/
  - .next/
  - .env.local (secrets, never opened)
  - AI-DLC's own install and workspace

### Packages Found
- dailyface — application — TypeScript — single Next.js App Router package; no workspaces

### Build System
- **Type**: npm, Next.js with Turbopack
- **Config Files**: package.json, next.config.ts, tsconfig.json, eslint.config.mjs
- **Build Dependencies**: none between packages (one package)

### APIs Discovered
- REST — app/api/analyze/route.ts — 1 (`POST`), real since PR #13
- REST — app/api/recommend/route.ts — 1 (`POST`)

### Frameworks & Libraries
- Next.js — 16.5.1 — pages and route handlers
- React — 19.3.1 — UI
- @mediapipe/tasks-vision — ^1.4.0 — browser face check and landmark skin read
- Tailwind CSS — 4.3.3 — styling

### How a filtered photo is handled today

1. **Browser check**: `checkFace` only counts faces (`lib/faceCheck.ts:64-71`). Nothing in the browser looks for a filter. `resizeImage` then re-encodes the photo as JPEG before the upload.
2. **Prompt**: the model is the only filter detector, and the prompt tells it to refuse:
   - `lib/analyzePrompt.ts:40`: "When the photo cannot be analysed, set "usable" to false and give the reason: too dark (too_dark), blurry (blurry), no face or the face is covered (face_not_visible), more than one face (multiple_faces) or a filter or heavy editing (filter_detected). Then add nothing else about the skin."
   - `lib/analyzePrompt.ts:36`: "When "usable" is true, the "reason" must be null: a usable photo never has a reason. Describe the skin you see even if the photo looks polished."
   - `lib/analyzePrompt.ts:25-26` repeats that `reason` is null when usable is true.
3. **JSON schema**: `lib/analyzePrompt.ts:65-72` makes `reason` an optional value from all five codes, not tied to `usable`. The schema therefore already accepts `usable: true` with `filter_detected`. Only Gemini gets it as a schema; Groq runs in JSON mode (`lib/llm/groq.ts:75`).
4. **Validator** (`lib/contract.ts`): two branches lose the signal.
   - `:145-149`, `usable: false`: `qualityFail()` (`:92-102`) replaces the whole answer. Any skin data the model sent is thrown away.
   - `:151-156` and `:170`, `usable: true` with a valid reason: the analysis is kept and the reason is overwritten with null. The comment at `:151-153` says this was seen with Gemini on a polished stock photo. `UsableAnalysis` fixes the type to `{ usable: true; reason: null }` (`:55`).
5. **Service** (`lib/analyzeService.ts:203-209`): an unusable answer is a valid answer. It returns 200 at once, is logged as `unusable_photo`, and Groq is not asked.
6. **Browser decision** (`lib/analyzeOutcome.ts:54-58`): any `usable: false` becomes `retake` with `QUALITY_MESSAGES[reason]`. Nothing is stored and consent is cleared. `:59-62` runs the validator a second time on usable answers, so the browser would drop a reason even if the server sent one.
7. **Upload page** (`app/upload/page.tsx`): `retake` shows the amber error box with "Choose another photo" (`:418-432`) and disables submit (`:457`). The text is "Your photo appears to have a filter applied. Please use an unfiltered photo." (`lib/qualityMessages.ts:16`).
8. **Report and recommendations**: neither page reads `photo_quality`.

So there are two outcomes today: the model refuses and the user gets no report, or the model answers and the user is never told about the filter.

### Can the frozen contract carry the signal?

- SPEC.md section 8 lists `filter_detected` as a value of `photo_quality.reason` (`SPEC.md:154`) and shows `usable: true` with `reason: null` as its example (`SPEC.md:129-132`). No sentence in section 8 says `reason` must be null when `usable` is true.
- `{ "usable": true, "reason": "filter_detected" }` therefore uses existing fields and allowed values only. The "reason is null when usable" rule lives in the code, the prompt and the tests, not in the SPEC text.
- A new field or a new value would change the frozen contract, which the project rules forbid.

### Caching and the second provider

- Photo analyses are never cached. `lib/llm/cache.ts` holds recommendation sentences only. Each submit is a new provider call against the daily cap of 150 (`lib/llm/config.ts:24`).
- At most two attempts: Gemini then Groq, or the only enabled provider twice (`lib/analyzeService.ts:153-157`). The second runs only after a failure or an invalid answer.
- `usable: false` with a null or unknown reason is invalid, so it moves to the next provider (`lib/contract.ts:146-148`). `usable: true` with an unknown reason is also invalid (`:154-156`).

### How the result is stored and passed on

- `app/upload/page.tsx:278-292`: on `report`, the validated object goes to `sessionStorage` `df_analysis`, `df_edits` is removed, `df_skin_analysis` is written if the browser read worked, then `/report` opens. `df_analysis` already includes `photo_quality`.
- If the browser read fails, an older `df_skin_analysis` is not removed (`:282-284`), so the report can show rows from an earlier photo. This exists today and is separate from the filter change.
- `app/report/page.tsx:69-74` parses `df_analysis` without validation. Its local `Analysis` type (`:20-27`) has no `photo_quality`.
- `applyEdits` copies the analysis with `...analysis` (`lib/userEdits.ts:84-88`), so `photo_quality` survives edits.
- `/recommendations` posts the edited analysis. `cleanRecommendBody` keeps only `skin_type`, `concerns`, `sensitivity_flags` and `summary` (`lib/recommendInput.ts:125-131`), so a reason never reaches product matching, the LLM or the sentence cache key.

### Where a warning could be shown

- **Report page**: the top of the card already has an amber notice style, used by the referral banner (`app/report/page.tsx:131-136`).
- **Upload page**: the page leaves for `/report` as soon as the result is stored (`app/upload/page.tsx:291`), so a message there would need an extra stop in the flow.
- **Recommendations page**: an amber banner with an icon exists at `app/recommendations/page.tsx:104-123`.
- Existing text that says no filters: `app/upload/guide/page.tsx:8`, `app/upload/page.tsx:377` and `:472`. SPEC US-2 AC1 requires the guidance.

### What SPEC.md says about filters

| Place | Text in short | Effect on the intent |
|---|---|---|
| `SPEC.md:62` US-2 AC1 | Guidance shows "no filters" | Stays true |
| `SPEC.md:69` US-3 AC1 | Retake for no face or more than one face | Not about filters |
| `SPEC.md:70` US-3 AC2 | If `usable = false`, show the reason and retake guidance | Holds as long as a filtered photo is returned as usable |
| `SPEC.md:50` section 5 | A failed quality check leads to retake guidance | Same |
| `SPEC.md:154` section 8 | `filter_detected` is an allowed reason | Can carry the signal |
| `SPEC.md:246` T3 | Dark, blurry, no-face and two-face photos | Filters are not in the manual test |

No SPEC line describes a warning that lets the analysis continue, so that behaviour is new.

### Test Coverage
- **Test Directories**: `__tests__/`
- **Test Frameworks**: node:test with node:assert/strict
- **Coverage Config**: absent

| Test | What it fixes today |
|---|---|
| `__tests__/contract.test.ts:171-183` | `usable: true` with any valid reason, `filter_detected` included, comes back with `reason: null` |
| `__tests__/contract.test.ts:185-217` | `usable: false` with any of the five reasons becomes the fixed quality-fail shape |
| `__tests__/contract.test.ts:51-63` | The reason list and the `QUALITY_MESSAGES` keys are exactly the five SPEC codes |
| `__tests__/analyzeOutcome.test.ts:35-41` | Every reason, `filter_detected` included, gives `retake` and stores nothing |
| `__tests__/analyzeOutcome.test.ts:109-125` | When consent is cleared |
| `__tests__/analyzeService.test.ts:244-261` | Every reason gives the quality-fail body from one attempt, with no Groq call |
| `__tests__/analyzeService.test.ts:74`, `:77-93` | The log outcomes and log fields are closed lists |
| `__tests__/analyzePrompt.test.ts:15-34`, `:82-107` | The prompt names `filter_detected`; schema fields and keywords. The filter sentence itself is not checked |
| `__tests__/qualityMessages.test.ts:9-14` | Each reason has a non-empty message |
| `__tests__/layout.test.ts:63-96` | Upload and report pages keep the shared layout classes; the report page has exactly two `<main className={CARD_MAIN_CLASS}>` |
| `__tests__/recommendSecurity.test.ts:160-171` | `lib/analyzeOutcome.ts` and the upload page reach no server-only module |

`reportRows.test.ts` and `analyzeSummary.test.ts` do not test filters. Pages have no behavioural tests.

### Code Quality Indicators
- **Linting**: ESLint 10, eslint.config.mjs
- **CI/CD**: none found
- **Documentation**: SPEC, PLAN and README present; module header comments cite requirement IDs

### Technical Debt Signals
- The report's dermatologist banner checks `referral_flag` only, not a `severe` concern (`app/report/page.tsx:132`), against SPEC US-5 AC4 and the project rule.
- `df_analysis` is parsed without a guard on the report and recommendations pages.
- A stale `df_skin_analysis` can survive a new analysis (`app/upload/page.tsx:282-284`).
- The landmark result is written to the browser console (`app/upload/page.tsx:223`).
- SPEC section 9 says a picture address on another website shows a drawing, but `productImageSrc` now accepts such addresses (`lib/recommendations.ts:97-106`).

## Handoff Summary
- **Intent-relevant finding**: "warn and continue" cannot be done in the page alone. When the model refuses a filtered photo there is no skin data to show: the prompt asks for none (`lib/analyzePrompt.ts:40`) and the validator discards any (`lib/contract.ts:145-149`). When the model does analyse one, the validator erases the reason (`lib/contract.ts:151-156`, `:170`), on the server and again in the browser.
- **Risks / follow-up**:
  - The section 8 contract is frozen, but `usable: true` with `reason: "filter_detected"` fits its existing fields and values. The team should confirm that reading.
  - The other four reasons must keep the retake flow (US-3 AC2).
  - Three test files assert today's filter behaviour and would change: contract, analyzeOutcome and analyzeService.
  - How reliably the model reports a filter is not shown by the code. Only the Gemini case in the `lib/contract.ts:151-153` comment is recorded.
  - The current `filter_detected` message asks for another photo, so it does not suit a warning that continues.
