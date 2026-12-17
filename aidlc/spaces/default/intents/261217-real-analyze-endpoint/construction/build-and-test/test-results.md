# Test results — A3, A4 and A5 real skin analysis

Run on 2026-12-17, branch `feat/A3-real-analyze`, Node v22.23.1, from the workspace root. Each distinct command was run once. The stage-level `unit-test-instructions.md` command (a subset of the whole suite) was not run separately: `npm test` runs every file in it, so running it again would double count.

## Commands

| Command | Exit | Result |
|---|---|---|
| `npm test` | 0 | tests 307, pass 307, fail 0, cancelled 0, skipped 0, todo 0 (duration about 1.4 s) |
| `npm run lint` | 0 | 12 problems: 0 errors, 12 warnings |
| `npm run build` | 0 | Next.js 16.5.1 compiled, TypeScript finished, 17 static pages generated; `ƒ /api/analyze` and `ƒ /api/recommend` listed as dynamic |
| `npx tsc --noEmit` | 0 | no output |

## Lint warnings (12, none from a rule that fails the run)

- `__tests__/cameraCapture.test.ts` lines 92 to 104: 9 `no-unused-vars` warnings for underscore-prefixed parameters.
- `app/upload/page.tsx` lines 93, 95, 98: 3 "Unused eslint-disable directive" warnings for `react-hooks/set-state-in-effect`. `git diff -U0 HEAD -- app/upload/page.tsx` has no changed line mentioning that rule, so these directives were already there.

## Failure details

None. No failing test, no build error, no type error.

## Coverage

No coverage tool in the project, and the team waived the 80% floor. No figure is reported (see COV-1 in the summary).

## Bundle and contract checks

| Check | Result |
|---|---|
| `grep -rl "GEMINI_API_KEY" .next/static` | no match |
| `grep -rl "GROQ_API_KEY" .next/static` | no match |
| `grep -rl "generativelanguage" .next/static` | no match |
| `grep -rl "api.groq.com" .next/static` | no match |
| `grep -rl "x-goog-api-key" .next/static` | one chunk, `.next/static/chunks/42hec6ocegf8j.js` |
| SPEC.md diff | 2 insertions, 1 deletion: line 289 (a new row at the end of section 15, AIDLC log, which runs from line 270) and line 294 (an open-decision checkbox in the first "## 16. Open decisions"). Section 8 (lines 125 to 160) has no changed line. |
| `package.json`, `package-lock.json` | no diff (no new dependency) |

`x-goog-api-key` classification: the text around the match is `Ea:{"Content-Type":"application/x-protobuf","x-goog-api-key":this.m}` inside a `this.u.send({url:"https://odml.pa.googleapis.com/v1/log", ...})` call, in a chunk that also carries MediaPipe `tasks-vision` code. It is the pre-existing MediaPipe telemetry logger (`@mediapipe/tasks-vision` is an unchanged dependency). The header value is a runtime property of that library, not one of this project's keys, and the chunk contains neither `generativelanguage` nor `GEMINI`. Not a finding.

## Where browser behaviour was checked

- Node tests (`node:test`, no DOM, no browser): the route service, the upload reader, the validator, the prompt, the summary checks and the page decision logic `lib/analyzeOutcome.ts`. This is integration-level evidence, not browser evidence.
- The person's real browser session on 2026-12-17, driven by the conductor in the in-app browser (session evidence from `code-summary.md`, section "Live check"; not run by this stage): the upload-to-report success path with one stock face photo. This is the only browser run.
- Not run in any browser: the unusable-photo retake screen through the real model, the error and "Try again" path, and the 22 s client timeout.

## Session evidence (not run by this stage)

From `code-summary.md`, "Live check", 2026-12-17: Gemini and Groq accept the image requests; Gemini answered in 2 to 8 s; fixes were made for `reason` set while `usable` is true and for an omitted `skin_type` or `summary` (10 of 10 runs passed afterwards); Groq judged one good photo `multiple_faces`; the report page shows a browser-side face analysis that can disagree with the AI result.

## Loop-Back Log

No loop-back was run.

## Addendum: report page change after approval

After this stage was approved, three report page changes were made (code summary, "Report page change"; commits `f903d31`, `3f43e0d` and `30d7992`). Re-run on the final tree (after the report rows and the display flag, commit `30d7992`): `npm test` 316 tests, 316 pass, 0 fail; `npm run lint` 0 errors (12 warnings, the same ones); `npm run build` compiled successfully; `npx tsc --noEmit` clean. The report page was checked by hand in the in-app browser (AI result with browser analysis stored; browser analysis only). The earlier 307-test figures above describe the tree at approval.
