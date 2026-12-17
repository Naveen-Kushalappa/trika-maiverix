# Code Summary: filter warning

A photo with a filter is now analysed when the face can be read. The upload page shows a warning first, and "Continue to report" opens the full report.

## Files changed

| File | Change |
|---|---|
| `lib/analyzePrompt.ts` | Asks for a full analysis with reason `filter_detected` when a filtered face can be read, and `face_not_visible` when the filter hides it. Says a polished-looking photo is not a filtered one. JSON schema unchanged |
| `lib/contract.ts` | A usable result keeps `filter_detected`; the other four reasons are still cleared |
| `lib/qualityMessages.ts` | The warning text |
| `lib/analyzeOutcome.ts` | The report decision carries the warning, or null |
| `app/upload/page.tsx` | Shows the warning and the "Continue to report" button; "Analyse my skin" is off while it shows |
| `__tests__/` contract, analyzePrompt, analyzeOutcome, analyzeService | 3 tests added, 2 changed to the new behaviour |
| `SPEC.md` | US-3 AC3 and one section 15 row. Section 8 is unchanged |

## Decisions

- The warning uses the page's existing amber message box, so there is no new component or colour.
- The result is saved before the warning shows. "Continue to report" only opens the page, with no second AI call.
- If the AI still refuses a filtered photo, the person gets the existing retake message.

## Added after Build and Test

The warning also has a "Choose another photo" link (FR2.6, `app/upload/page.tsx`). It does the same as the link in the retake message.

## Test results

- Whole suite: 353 passed, 0 failed (350 before the change).
- Lint: 0 errors and 12 warnings, none on changed lines. Build: passes.

Checked in the browser, with a sample face photo and a fixed answer in place of the AI:

| Check | Result |
|---|---|
| Filtered result: the exact warning shows and the report does not open by itself | Pass |
| "Continue to report" opens the report by keyboard, with no second analysis | Pass |
| Choosing another photo goes to the consent page, and the warning is gone | Pass |
| A hidden-face result shows the retake message and stores nothing | Pass |
| A result with no filter opens the report straight away | Pass |

## Not tested

- Real filtered photos with the real AI (requirements A2). The tests and browser checks use fixed answers, so they do not show how often the AI notices a filter or wrongly reports one.
- A screen reader. The warning uses `role="alert"`, which screen readers announce.

## Deviations from the plan

None.

## Found while testing, not changed

When a second photo is analysed without reloading the page, the browser's own skin check fails with a timestamp error (`detectForVideo(image, 0)` in `lib/faceCheck.ts`). The upload carries on, but the report can then show skin colour and swelling from the earlier photo, because the old `df_skin_analysis` is not removed. The code involved was there before this work.
