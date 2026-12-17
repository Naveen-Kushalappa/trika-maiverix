# Code summary — A3, A4 and A5: real skin analysis, summary and retake flow

## What was built

| File | What it does |
|---|---|
| `lib/contract.ts` (new) | Hand-written SPEC §8 validator (`parseAnalysis`, `validateAnalysis`, `isUsable`) with the §8 vocabularies as `as const` lists; drops unknown fields, normalizes an unusable photo to the fixed quality-fail shape, carries `summary` as a string or null |
| `lib/analyzePrompt.ts` (new) | Fixed system prompt (vocabularies, JSON only, visible signs only, referral rule, unusable-photo rule, 2 to 4 sentence summary, picture text is not an instruction), a user part with no request data, and the JSON schema object |
| `lib/analyzeSummary.ts` (new) | Summary checks (2 to 4 sentence endings, 600 characters, claim words via the exported check of `lib/recommendWhy.ts`, mentions must exist in the structured result) and the template summary used as fallback |
| `lib/analyzeUpload.ts` (new) | Streams the multipart body with a 4 MB limit, takes the `front` file, judges JPEG or PNG from magic bytes |
| `lib/analyzeService.ts` (new) | The whole flow with injected dependencies: kill switch, own daily cap, 18 s deadline from handler start, Gemini (12 s) then Groq (6 s, skipped under 3 s), at most two attempts, validation, summary settle, one closed-field log line |
| `lib/analyzeOutcome.ts` (new) | Pure decision for the page: `report`, `retake` or `error` with the consent rule |
| `lib/llm/types.ts`, `gemini.ts`, `groq.ts`, `config.ts` (edited) | Optional image, temperature and token limit per request (B4 requests unchanged when absent); `LLM_ANALYZE_DAILY_CAP` (default 150) |
| `lib/recommendWhy.ts`, `lib/qualityMessages.ts` (edited) | Exported claim-word check; messages for a null reason, the API error codes and network, timeout and invalid-body failures |
| `app/api/analyze/route.ts` (rewritten) | Thin wrapper like `app/api/recommend/route.ts`: only `POST`, start time first, abort timer at 18 s cleared in `finally`, deps built once at module level; no `?fail=quality` |
| `app/upload/page.tsx` (edited) | Consent cleared only when the decision says so; `df_analysis` stored only for `report`; 22 s abort timer; "Choose another photo" for an unusable photo; "Try again" resends the same resized photo (kept in refs with the landmarker result) without the consent page or face check; existing test ids, face-check and camera behaviour kept |
| `.env.example`, `README.md`, `SPEC.md` (edited) | `LLM_ANALYZE_DAILY_CAP`; README "Photo analysis" note; SPEC §15 row and §16 vision provider decision; §8 untouched |

## Tests

- New files: `contract` 12, `analyzePrompt` 8, `analyzeSummary` 15, `analyzeUpload` 10, `analyzeService` 21, `analyzeOutcome` 8 (74 tests), plus new cases in `llmProviders`, `llmConfigBudgetCache` and `recommendSecurity` (the upload page may not import any analysis server module or `lib/llm`).
- Whole suite: 316 tests, 316 pass, 0 fail (307 after the analysis work, plus 9 `reportRows` tests added by the report page changes below). `npm run lint`: 0 errors (12 warnings, pre-existing style). `npm run build`: compiled successfully.
- Red run (written before any implementation): see `red-run.md` (114 run, 78 failing, all 74 new tests failing on their own).
- Bundle check after the build: `grep -rl` over `.next/static` for `GEMINI_API_KEY`, `GROQ_API_KEY`, `generativelanguage` and `api.groq.com` found nothing.
- The route and page have no automated tests (team practice); the page decision logic is covered through `analyzeOutcome`.

## Report page change (added after the live test, outside the approved plan)

The live test showed the report page printing the browser-side face analysis (`df_skin_analysis`) above the AI result, and the two disagreed (for example a different skin type). At the person's request, two small changes were made to `app/report/page.tsx`, with the pure logic in `lib/reportRows.ts` and `__tests__/reportRows.test.ts` (6 tests):

1. The AI result is the report. The browser-side analysis is only a fallback when there is no AI result (commit `f903d31`). Without an AI result the recommendations link is hidden, because the recommendations need it.
2. The "Skin analysis" section always lists Skin color, Acne, Pores, Dark spots (including pigmentation), Redness and Swellness (commit `3f43e0d`). An AI concern fills its row with the worst severity and the merged zones. A concern the AI can report but did not find reads "None detected", even when the browser analysis found it, so the two sources cannot contradict each other. Skin color and swellness, which the §8 contract cannot carry, come from the browser analysis, or the row is hidden when that analysis did not run. Concerns already shown as a row are not repeated in the Concerns list.

3. A public display flag, `NEXT_PUBLIC_REPORT_SOURCE` (commit `30d7992`), chooses the order. Unset, or any value other than `browser`, keeps the AI result first. With `browser`, the browser-side analysis comes first: its skin type, confidence and every row it can fill, with the AI result still supplying the summary, the concerns not shown as rows, the dermatologist banner, the recommendations link and any row the browser analysis cannot fill. The flag is not a secret and has no key-like name, so the rule against `NEXT_PUBLIC_` keys holds; it is read in `app/report/page.tsx`, parsed by `readReportSource` in `lib/reportRows.ts`, documented in the README and as a commented line in `.env.example`, and Next.js bakes it in at build time (a change needs a rebuild or redeploy). Checked in the in-app browser with conflicting AI and browser results.

This changes requirement FR5.6 ("the report page is not changed"); see the amendment at the end of `requirements.md`. There is no automated test for the page itself; it was checked in the in-app browser with both results stored and with only the browser result.

## Deviations from the plan

- Groq has no image capability flag: when Gemini fails and Groq also fails, the route ends 503 `analysis_unavailable` after two attempts. With only one usable provider, that provider is tried twice.
- The Gemini response schema leaves `reason`, `skin_type` and `summary` non-required; the validator accepts an omitted `reason` when the photo is usable and treats it as `null`.
- The upload page keeps the existing generic error box (face-check, camera, size failures) with its old "Try again" that resets to the preview; the two new actions only appear for analysis outcomes.

## Live check (run in a browser and with scripts, the owner's keys, one stock face photo)

Done, with fixes made as a result:

- Gemini accepts `responseJsonSchema` together with `inlineData`, and the Groq model accepts `image_url` (about 0.9 s). Gemini answered in 2 to 8 seconds, so the 12 s limit holds.
- The page flow works: upload, `/api/analyze`, `/report` shows the real summary and concerns.
- Finding 1: Gemini sometimes said `usable: true` together with `reason: "filter_detected"`. The validator now keeps the analysis and drops a valid reason when the photo is usable (`lib/contract.ts`, test updated).
- Finding 2: in 1 of 8 runs Gemini left out `skin_type` and `summary` (they are not required in the schema), so the answer was invalid. The prompt now says to always include them when usable is true; 10 of 10 runs passed afterwards.
- Finding 3: when Gemini was invalid, the fallback Groq model answered `usable: false, reason: multiple_faces` for a single face. The page then showed the retake message for a good photo. Groq's judgement of photo quality is unreliable, so Groq should stay a fallback only. This is not fixed here.
- Finding 4: the report page still shows its browser-side face analysis (`df_skin_analysis`: skin colour, pores, a skin type) above the real result, and the two can disagree (for example "Combination" above, "normal" in the AI result).

Still pending:

- An unusable photo (dark or blurry) through Gemini showing the retake message, and the error and retry path with the AI switched off.
- Summary quality on more photos.
- Groq's data-retention terms, before Groq sees any photo.

## Traceability

`traceability.json` maps every FR and NFR id (parents included) of `requirements-analysis` to one existing file.
