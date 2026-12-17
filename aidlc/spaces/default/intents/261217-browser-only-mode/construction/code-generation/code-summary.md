# Code summary — Browser-only mode

> **Written after development.** The code below was built earlier as a plain commit, not through this workflow: commit `ad4bc71` ("feat(us-4): skip the vision model when the report source is browser", PR #19). No plan came first. SPEC §15 already says "done as a plain commit without AI-DLC". In this stage the code was read, its tests were run, and the records were written to match it.

## What the code does

With the public flag `NEXT_PUBLIC_REPORT_SOURCE=browser` and a usable browser-side skin analysis, the upload page stores an analysis in the SPEC §8 shape and goes to the report without calling `/api/analyze`. In every other case the AI path runs as before.

## Files

| File | Role |
|---|---|
| `lib/browserAnalysis.ts` (82 lines) | `browserToAnalysis()` converts the browser result to §8: skin type must be oily, dry, combination or normal; acne, pores, dark spots and redness become `acne`, `enlarged_pores`, `dark_spots`, `redness` with their severity and de-duplicated, valid zones; `sensitivity_flags` is `["redness"]` or `["none"]`; `referral_flag` is true only for severe acne; confidence low, medium or high, else low; `summary` is `null`. `chooseAnalysisPath()` returns `browser` only for the browser flag plus a convertible result, else `ai` |
| `app/upload/page.tsx` | reads the flag with `readReportSource()`, calls `chooseAnalysisPath()` and, on the browser path, stores `df_analysis` and `df_skin_analysis`, clears consent and goes to the report |
| `__tests__/browserAnalysis.test.ts` (46 lines) | 5 tests |
| `README.md`, `SPEC.md` §15 | the flag note and one row; §8 untouched |

## Test run (today, on current code)

`node --experimental-transform-types --test __tests__/browserAnalysis.test.ts`: tests 5, pass 5, fail 0.

## Deviations and gaps

- The plan did not exist when the code was written; it describes the code afterwards.
- The upload page has no automated test (team practice), and the browser path was not click-tested end to end here.
- The module keeps its own copy of the §8 zone codes because `lib/recommendInput.ts` is a server module (NFR2); a change to the zone list would need both updated.
- In this mode no model judges photo quality; only the no-face and two-face checks run (stated in the requirements).
