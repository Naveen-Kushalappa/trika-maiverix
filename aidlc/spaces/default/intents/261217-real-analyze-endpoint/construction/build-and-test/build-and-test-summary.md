# Build and Test summary — A3, A4 and A5 real skin analysis

Scope express, Test Strategy Minimal, zero-Unit stage-level Code Generation. Run on 2026-12-17.

## Overall status

- Build: success (`npm run build` exit 0; `npx tsc --noEmit` exit 0).
- Tests: `npm test` exit 0, 307 tests, 307 pass, 0 fail, 0 skipped.
- Lint: exit 0, 0 errors, 12 warnings (all existing style warnings; see `test-results.md`).
- Traceability: PASS, 46 of 46 IDs built, 0 uncovered (`cross-unit-traceability.md`).
- Failure predicate: **the stage has not fully succeeded**. Every command passed, but several applicable targets are `Unverified` because they need the person's keys and a real browser, and no later stage owns them (matrix below). They are listed as outstanding items for the approval gate.

Prerequisites: Node 22 or newer, `npm install`; keys only for the manual live checks.

## Test type inventory

| Type | File | Notes |
|---|---|---|
| Unit (Node) | 6 new files: `contract` 12, `analyzePrompt` 8, `analyzeSummary` 15, `analyzeUpload` 10, `analyzeService` 21, `analyzeOutcome` 8 (74 tests), plus new cases in `llmProviders`, `llmConfigBudgetCache`, `recommendSecurity` | Providers, fetch, clock and timers are faked |
| Build instructions | `build-instructions.md` | |
| Integration (manual, live) | `integration-test-instructions.md` | Written although Minimal does not require it |
| Security | `security-test-instructions.md` | Bundle grep, logs, key handling |
| Performance | `performance-test-instructions.md` | Deadline tests and how to time the live route |

## Coverage expectations

The team waived the 80% line-coverage floor for this hackathon and the project has no coverage tool. Every new `lib/` module has a test file; the route wrapper and the upload page have none (team practice).

## Target Verification Matrix

"Node" means the `node:test` run in `npm test` (no DOM, no browser). "Session" means the person's real browser session of 2026-12-17 that the conductor drove in the in-app browser, as recorded in `code-summary.md`, "Live check"; this stage did not run it, and it counts as a real browser run for the upload-to-report success path only.

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| BUILD-1 | NFR6.2; build-instructions | `npm run build` exits 0 | exit 0, 17 pages, `ƒ /api/analyze` listed | command output, `test-results.md` | build-and-test | Met |
| TYPE-1 | NFR7.1 (strict types) | `npx tsc --noEmit` exits 0 | exit 0, no output | command output | build-and-test | Met |
| TEST-1 | NFR6.2; Testing Contract | whole suite green | 307 run, 307 pass, 0 fail | `npm test` output | build-and-test | Met |
| LINT-1 | NFR6.2; team.md | `npm run lint` 0 errors | exit 0, 0 errors, 12 warnings | `npm run lint` output | build-and-test | Met |
| FR1 | requirements FR1.1 to FR1.5 | route reads `front`, JPEG/PNG by bytes, 4 MB stream limit, 200 shape, error codes, `?fail=quality` removed | Tests for the upload reader and the service error codes pass (Node); `app/api/analyze/route.ts` has no `fail` or `quality` text | `analyzeUpload` and `analyzeService` tests; `grep -n "fail\|quality" app/api/analyze/route.ts` empty | build-and-test | Met |
| FR2 | FR2.1 to FR2.4 | image, prompt at temperature 0, Gemini then Groq, at most 2 attempts, untrusted-photo wording | Service and prompt tests pass (Node); Gemini and Groq accepted real image requests (session) | `analyzeService`, `analyzePrompt` tests; code-summary "Live check" | build-and-test | Met |
| FR3 | FR3.1 to FR3.4 | strict §8 validator, unusable photo gives fixed shape | 12 contract tests pass (Node); 10 of 10 live runs valid after the prompt fix (session) | `contract.test.ts`; code-summary | build-and-test | Met |
| FR4 | FR4.1 to FR4.3 | 2 to 4 sentence summary checks, template fallback, null when unusable | 15 summary tests pass (Node) | `analyzeSummary.test.ts` | build-and-test | Met |
| FR5-LOGIC | FR5.1, FR5.2, FR5.3, FR5.5 (decision logic) | pure decision for usable, unusable, error codes, network, timeout, consent rule | 8 outcome tests pass (Node) | `analyzeOutcome.test.ts` | build-and-test | Met |
| FR5-SUCCESS | FR5.1 success path, FR5.6 | upload goes to `/report` with the real result | Worked in the real browser with one stock photo (session) | code-summary "Live check" | build-and-test | Met |
| FR5-RETAKE | FR5.1 (unusable photo) | page shows retake message and "Choose another photo" for an unusable photo through the real model | Not run in any browser | none | Mahanth (manual L2; no later stage owns it) | Unverified |
| FR5-RETRY | FR5.2, FR5.3, FR5.4 (page wiring) | "Try again" resends the same photo without the consent page; consent kept on failure; 22 s abort | Page has no test; not run in a browser | none | Mahanth (manual L3; no later stage owns it) | Unverified |
| FR6 | FR6.1, FR6.2 | image, temperature, token limit optional; B4 requests unchanged | provider and config tests pass (Node) | `llmProviders`, `llmConfigBudgetCache` tests | build-and-test | Met |
| FR7 | FR7.1 | `.env.example`, README, SPEC §15 row and §16 decision; §8 untouched | SPEC.md diff has line 289 (§15) and line 294 (§16) only; none in lines 125 to 160 (§8) | `git diff -U0 -- SPEC.md`; `.env.example` and README are in `git status` as modified | build-and-test | Met |
| SPEC8-1 | Constraints; project rule | no change to SPEC §8 | no hunk inside §8 | `git diff -U0 -- SPEC.md` | build-and-test | Met |
| NFR1.1 | NFR1.1 | route ends within 18 s of handler start | Fake-clock tests with hanging providers pass (Node) | `analyzeService.test.ts` "the whole route ends at 18 s" | build-and-test | Met |
| NFR1.2 | NFR1.2 | Gemini up to 12 s, Groq up to 6 s, skipped under 3 s | Fake-clock tests pass (Node); live Gemini answered in 2 to 8 s (session) | `analyzeService.test.ts`; code-summary | build-and-test | Met |
| NFR1.3 | NFR1.3 | validation and summary checks under 50 ms | No timing was measured | none | Mahanth (no stage owns it; see performance-test-instructions) | Unverified |
| LIVE-TIME | NFR1.1; US-4 AC3 | user-visible time under 20 s on the live route including the failure path | Success path seen at 2 to 8 s for Gemini (session); failure path and host timing not measured | code-summary | Mahanth (manual L4; no later stage owns it) | Unverified |
| NFR2.1 | NFR2.1 | photo never written to disk, DB, log, error, cache | No `fs`, `writeFile` or cache code in the new modules; log-line test passes (Node) | `grep` of `lib/analyzeService.ts`, `lib/analyzeUpload.ts`, route; `analyzeService.test.ts` | build-and-test | Met |
| NFR2.2 | NFR2.2; T8 | no key name or provider host in client bundle; keys server-only | four greps over `.next/static` found nothing; security tests pass (Node) | grep results in `test-results.md`; `recommendSecurity.test.ts` | build-and-test | Met |
| SEC-XGOOG | NFR2.2 (classification) | `x-goog-api-key` not from this project | One match in a MediaPipe telemetry chunk (`odml.pa.googleapis.com/v1/log`), pre-existing, unchanged dependency | `test-results.md` classification | build-and-test | N/A |
| NFR2.3 | NFR2.3 | no analytics on the upload page | `grep -rniE "gtag\|analytics\|plausible\|posthog\|segment" app/upload lib/analyzeOutcome.ts` empty | grep output | build-and-test | Met |
| NFR2.4 | NFR2.4 | stream limit, type from bytes | 10 upload tests pass (Node) | `analyzeUpload.test.ts` | build-and-test | Met |
| NFR2.5 | NFR2.5 | answer validated strictly, summary checked | contract and summary tests pass (Node) | `contract.test.ts`, `analyzeSummary.test.ts` | build-and-test | Met |
| NFR2.6-REQ | NFR2.6 | provider gets only image, fixed prompt, schema | request-body test passes (Node) | `analyzeService.test.ts` "the provider gets the image, the fixed prompt..." | build-and-test | Met |
| NFR2.6-GROQ | NFR2.6 | Groq's retention terms checked before Groq sees photos | Not checked; Groq already received one stock photo in the session | none | Mahanth (before real photos reach Groq; no later stage owns it) | Unverified |
| NFR3.1 | NFR3.1 | daily cap per provider call, default 150, `analysis_busy` | cap tests pass (Node) | `analyzeService.test.ts`, `llmConfigBudgetCache.test.ts` | build-and-test | Met |
| NFR3.2 | NFR3.2 | `LLM_DISABLED=1` gives `analysis_unavailable`, no call | kill-switch tests pass (Node); not run through a browser | `analyzeService.test.ts` | build-and-test | Met |
| NFR3.3 | NFR3.3 | photo answers never cached | No cache code in `lib/analyzeService.ts` (one comment only) | `grep -niE cache lib/analyzeService.ts` | build-and-test | Met |
| SPEND-1 | NFR3 (cost control) | provider spend cap confirmed on the paid account | Not confirmed | none | Mahanth (account owner; no later stage owns it) | Unverified |
| NFR4 | NFR4.1 to NFR4.3 | no invented analysis; `internal_error` leaks nothing; same checks for both providers | service tests pass (Node) | `analyzeService.test.ts` | build-and-test | Met |
| NFR4-LIVE | NFR4.1 | friendly error and retry with the AI off, in a browser | Not run | none | Mahanth (manual L3) | Unverified |
| NFR5.1 | NFR5.1 | closed-field log lines | log-line test passes (Node) | `analyzeService.test.ts` | build-and-test | Met |
| NFR5-HOST | NFR5.1; Deployment note | host logs show only the closed fields | No host exists in this run | none | Jayaprakash (E1 host owner; no planned stage verifies it) | Unverified |
| NFR6.1 | NFR6.1 | tests for validator, summary, prompt, template, faked I/O | 74 new tests, red run 78 failing before the code (`red-run.md`), all pass now | `red-run.md`; `npm test` | build-and-test | Met |
| NFR6.2 | NFR6.2 | suite, lint and build pass | all four commands exit 0 | `test-results.md` | build-and-test | Met |
| NFR6.3 | NFR6.3 | service takes dependencies as arguments | service tests inject all dependencies (Node) | `analyzeService.test.ts` | build-and-test | Met |
| NFR6.4 | NFR6.4; SPEC §13 T3 | page and report checked by hand in a browser with real photos | One good photo through upload and report (session); the T3 cases (unusable photo, more photos) not run | code-summary | Mahanth (manual L1, L2, L5; no later stage owns it) | Unverified |
| NFR7.1 | NFR7.1 | no new dependency; strict types; named exports | `package.json` and `package-lock.json` have no diff; tsc and lint pass | `git diff --name-only -- package.json package-lock.json` empty | build-and-test | Met |
| NFR7.2 | NFR7.2 | Next.js 16 guide read before the route | Code Generation plan Step 1 is ticked `[x]`; not independently checkable | `code-generation-plan.md` | build-and-test | Met |
| CI-1 | Testing Contract, team.md (CI before merge) | CI runs the tests before merge | The plan runs no CI Pipeline (the team's CI workflow, `.github/workflows/`, is a separate open item and does not exist yet) | `aidlc-state.md` lists `ci-pipeline` as SKIP | n/a | N/A |
| COV-1 | Testing Contract; team.md | no coverage floor | The team waived the 80% floor and the project has no coverage tool, so no figure is reported; no coverage target applies | `code-generation-plan.md` "Coverage"; team.md | n/a | N/A |

## Readiness assessment

- Build-ready: yes.
- Test-ready: yes for the automated suite (307 of 307).
- Deployment-ready: not confirmed. The automated checks pass, but the unusable-photo screen, the error and retry path, summary quality on more photos, Groq's terms, host logs and the spend cap have not been checked, and nobody is scheduled to check them.

## Outstanding items for the approval gate (all `Unverified`, no later stage owns them)

1. FR5-RETAKE: unusable photo through the real model shows the retake screen (Mahanth, manual L2).
2. FR5-RETRY and NFR4-LIVE: error and "Try again" path with `LLM_DISABLED=1` in a browser (Mahanth, L3).
3. LIVE-TIME: live timing of the failure path and host timing (Mahanth, L4).
4. NFR6.4: more photos and summary quality (Mahanth, L1, L2, L5).
5. NFR2.6-GROQ: Groq retention terms (Mahanth, before real photos reach Groq).
6. NFR5-HOST: host log content (Jayaprakash, with E1).
7. SPEND-1: provider spend cap (Mahanth, account owner).
8. NFR1.3: no timing measurement for the 50 ms target.

Known findings from the live session, not fixed in this work: Groq judged one good photo `multiple_faces` (Groq should stay a fallback only); the report page shows a browser-side face analysis that can disagree with the AI result.

Browser note for the gate: the success path was run in a real browser (the person's session); the page's unusable-photo and error paths were checked only through their decision logic in Node, not in a browser.
