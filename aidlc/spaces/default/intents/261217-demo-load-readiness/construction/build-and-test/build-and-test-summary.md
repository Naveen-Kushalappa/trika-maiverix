# Build and Test summary — Demo load readiness

Scope express, Test Strategy Minimal, zero-Unit stage-level Code Generation. Run on 2026-12-17.

## Overall status

- Build: success (`npm run build` exit 0; `npx tsc --noEmit` exit 0).
- Tests: `npm test` exit 0, 434 tests, 434 pass, 0 fail.
- Lint: exit 0, 0 errors, 12 warnings that existed before this work.
- Traceability: PASS, 25 of 25 IDs built, 0 uncovered (`cross-unit-traceability.md`).
- Load: 50 simultaneous users against a local production build with real providers: no failed request on either route in the final runs (`test-results.md`).
- Failure predicate: every command passed and every target this stage can run is `Met`. Two targets are `Unverified` because they need the deployed Vercel site and no later stage owns them (`FR3-HOST`, `LOAD-HOST`); they are the owner's checks and are listed below for the approval gate.

Prerequisites: Node 22 or newer, `npm install`; provider keys only for the load run.

## Test type inventory

| Type | File | Notes |
|---|---|---|
| Unit (Node) | `__tests__/analyzeOutcome.test.ts`, `__tests__/analyzeService.test.ts`, `__tests__/recommendService.test.ts`, `__tests__/llmConfigBudgetCache.test.ts`, `__tests__/recommendSecurity.test.ts`, new `__tests__/loadTest.test.ts` | the fallback rule, the retry, the windows, the caps, the route time limits, the load statistics and verdict |
| Load (manual, real providers) | `scripts/load-test.mjs`, see `build-instructions.md` | run in this stage; the same command is the demo gate |
| Build instructions | `build-instructions.md` | |

## Coverage expectations

The team waived the 80% line-coverage floor for this hackathon and the project has no coverage tool. Every new rule has a test.

## Target Verification Matrix

"Node" means the `node:test` run in `npm test`. "Load run" means `scripts/load-test.mjs` against a local production build with the owner's keys (one laptop, one server process).

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| BUILD-1 | build-instructions | `npm run build` exits 0 | exit 0 | `test-results.md` | build-and-test | Met |
| TYPE-1 | strict types | `npx tsc --noEmit` exits 0 | exit 0 | command output | build-and-test | Met |
| TEST-1 | Testing Contract | whole suite green | 434 run, 434 pass, 0 fail | `npm test` output | build-and-test | Met |
| LINT-1 | team.md | `npm run lint` 0 errors | exit 0, 0 errors | `npm run lint` output | build-and-test | Met |
| FR1 | requirements FR1.1 to FR1.5 | Gemini 5.8 s of a 6.5 s deadline, Groq the backup with the time left, template sentences on a double failure, an instant failure moves on at once | the timer, ordering and fallback cases pass (Node) | `recommendService.test.ts` | build-and-test | Met |
| FR2 | FR2.1 to FR2.5 | fallback rule for non-photo failures; no fallback for 400, 413 and unusable photos | 12 rule cases pass (Node); the page change is a call to the helper | `analyzeOutcome.test.ts`; `app/upload/page.tsx` | build-and-test | Met |
| FR2-PAGE | FR2.1 on the real page | on a failed analysis with a browser result, the page opens the report | on a production build with the AI path on and a server with `LLM_DISABLED=1` (the analyze route answered 503 `analysis_unavailable`), a real photo upload in the browser pane (a real browser engine) went to `/report` with the analysis built from the browser result (no summary, concerns found) and no error screen | `test-results.md` "Page check of the fallback" | build-and-test | Met |
| FR2.6 | FR2.6 | one more Gemini attempt after two failures, at most three calls, cap counted per call, never after an unusable answer | 7 cases pass (Node); in the load run all 50 photo analyses answered (was 45 with 5 failures) | `analyzeService.test.ts`; `test-results.md` | build-and-test | Met |
| FR3 | FR3.1 | `maxDuration` 30 s and 10 s | static checks pass (Node) | `recommendSecurity.test.ts` | build-and-test | Met |
| FR3-HOST | FR3.1 on the host | Vercel honours `maxDuration` | not tested on Vercel | none | Mahanth (run the script against the deployed URL) | Unverified |
| FR4 | FR4.1, FR4.2 | default caps 1,000 and 400, still overridable; degrade on a cap | config and cap cases pass (Node); kill-switch run: 50 of 50 answered from templates in 122 ms at most | `llmConfigBudgetCache.test.ts`; `test-results.md` | build-and-test | Met |
| FR5 | FR5.1 to FR5.6 | the load script | 8 tests pass (Node); both routes run for real; PASS on the final runs | `loadTest.test.ts`; `test-results.md` | build-and-test | Met |
| LOAD-REC | NFR2; SPEC 5 s target (owner accepted 6.5 s) | 50 at once: no 5xx, p95 within 7 s | 200 for all 50 in three runs; p95 6.6 s (with 4 on template sentences) and 4.6 s (none) | `test-results.md` | build-and-test | Met |
| LOAD-ANA | NFR2; SPEC 20 s target | 50 at once: no 5xx, p95 within 20 s | 200 for all 50; p95 10.4 s | `test-results.md` | build-and-test | Met |
| LOAD-HOST | the demo | 50 at once on the deployed site | not run on the deployed site; the laptop run is one process | none | Mahanth (same script with the Vercel URL, the day before the demo) | Unverified |
| FR6 | FR6.1 | README limits, caps and demo checklist; SPEC row | present; §8 untouched | `README.md`; `git diff -U0 origin/main -- SPEC.md` | build-and-test | Met |
| NFR1 | NFR1 | no new dependency or variable; §8 unchanged | no `package.json` diff | `git diff --stat origin/main` | build-and-test | Met |
| NFR4 | NFR4 | no key or provider host in the client bundle; the script names no key | four greps over `.next/static` found nothing; a static test checks the script | `test-results.md`; `recommendSecurity.test.ts` | build-and-test | Met |

## Readiness assessment

Build-ready: yes. Test-ready: yes. Deployment-ready: yes for the code; three checks need the owner on the real host (below).

## Known limitations and outstanding items

- **Vercel** behaviour (`maxDuration`, several instances, closeness to Google) and a load run against the deployed URL are the owner's (`FR3-HOST`, `LOAD-HOST`). Counters and caps are per server instance, so they are a best-effort guard; the Google spend cap is the backstop.
- **Groq's "unusable photo" answers.** In the final photo run 2 of 50 users got an "unusable photo" verdict from Groq after Gemini failed. Groq's quality judgement is known to be unreliable, so some users could be asked to retake a good photo. A fix (retry Gemini once before accepting such a verdict) is not part of this work.
- **Recommendation window.** Up to 6.5 s, a deliberate step over the SPEC §7 target of under 5 s; the longest wait seen was 6.6 s.
