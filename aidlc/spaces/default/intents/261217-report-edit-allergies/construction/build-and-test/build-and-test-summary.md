# Build and Test summary — Allergies and edit on the report page

Scope express, Test Strategy Minimal, zero-Unit stage-level Code Generation. Run on 2026-12-17, after `origin/main` was merged into the branch.

## Overall status

- Build: success (`npm run build` exit 0; `npx tsc --noEmit` exit 0).
- Tests: `npm test` exit 0, 343 tests, 343 pass, 0 fail.
- Lint: exit 0, 0 errors, 12 warnings that existed before this work.
- Traceability: PASS, 16 of 16 IDs built, 0 uncovered (`cross-unit-traceability.md`).
- Failure predicate: not triggered. Every command passed and every applicable target is `Met`.

Prerequisites: Node 22 or newer, `npm install`.

## Test type inventory

| Type | File | Notes |
|---|---|---|
| Unit (Node) | `__tests__/userEdits.test.ts` (new) | skin type and concern edits, unreadable saved values, allergy cleaning, every allergy option is a real ingredient |
| Unit (Node) | allergy cases in `recommend`, `recommendInput`, `recommendClient`, `recommendService` tests | a flagged ingredient never appears for any skin type or budget tier on the real catalogue; cleaned input; request body; cache key |
| Build instructions | `build-instructions.md` | |

Minimal strategy: no integration, performance or security instruction files are generated.

## Coverage expectations

The team waived the 80% line-coverage floor for this hackathon and the project has no coverage tool. The new module and every changed rule have tests; the two pages have none (team practice) and were checked by hand.

## Target Verification Matrix

"Node" means the `node:test` run in `npm test`. "Browser pane" means the in-app browser, a real browser engine, driven by hand once.

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| BUILD-1 | build-instructions | `npm run build` exits 0 | exit 0 | `test-results.md` | build-and-test | Met |
| TYPE-1 | strict types | `npx tsc --noEmit` exits 0 | exit 0 | command output | build-and-test | Met |
| TEST-1 | Testing Contract | whole suite green | 343 run, 343 pass, 0 fail | `npm test` output | build-and-test | Met |
| LINT-1 | team.md | `npm run lint` 0 errors | exit 0, 0 errors | `npm run lint` output | build-and-test | Met |
| FR1 | requirements FR1.1 to FR1.6 | edit panel, skin type, concerns, allergy list, save/cancel/reset, edited view | seen in the browser pane (skin type, removed concern, three allergies, pills, no acne row); allergy list checked against the catalogue (Node) | `test-results.md` "Page check"; `userEdits.test.ts` | build-and-test | Met |
| FR2 | FR2.1, FR2.2 | edits kept in the session, applied on the recommendations page, removed on a new analysis | recommendations showed dry-skin products without the flagged ingredients (browser pane); saved-edit reading tested (Node) | `test-results.md`; `userEdits.test.ts` | build-and-test | Met |
| FR2-CLEAR | FR2.1 (removal on a new analysis) | `df_edits` removed when a new analysis is stored | with `df_edits` set, a real photo upload through the page ended on `/report` with `df_edits` null and `df_analysis` stored (browser pane) | `test-results.md` "Page check" | build-and-test | Met |
| FR3 | FR3.1 to FR3.3 | optional `allergies`, flagged ingredient never picked, cache key includes allergies, not in the prompt | allergy cases pass (Node) | `recommend`, `recommendInput`, `recommendService` tests | build-and-test | Met |
| FR4 | FR4.1 | pure module | `lib/userEdits.ts` has no React, Next or I/O imports; tests pass (Node) | `userEdits.test.ts` | build-and-test | Met |
| NFR1 | NFR1 | §8 and the response shape unchanged; a request without allergies behaves as before | existing recommend tests still pass; SPEC diff is one §15 hunk | `npm test`; `git diff -U0 origin/main -- SPEC.md` | build-and-test | Met |
| NFR2 | NFR2 | nothing stored on the server, no analytics | edits only in `sessionStorage`; no analytics code added | `grep -rniE "gtag\|analytics\|plausible\|posthog" app/report lib/userEdits.ts` empty | build-and-test | Met |
| NFR3 | NFR3 | 44 px controls, Tailwind only, brand colours | `min-h-11` on controls (edit button measured 44 px in the browser pane); no inline style | browser pane; `app/report/page.tsx` | build-and-test | Met |
| NFR4 | NFR4 | tests for the pure logic and the route behaviour | tests listed above pass (Node) | `npm test` | build-and-test | Met |
| SEC-1 | project rule | no key name or provider host in the client bundle | four greps over `.next/static` found nothing | `test-results.md` | build-and-test | Met |

## Readiness assessment

Build-ready: yes. Test-ready: yes. Deployment-ready: yes for this change; no environment variable or setting is needed.

## Known limitations

- The allergy list is a closed list of 15 ingredients; free text and a longer list are later decisions.
- The panel appears only when there is an AI result (a browser-only analysis cannot be edited yet).
- The two pages have no automated test (team practice) and were checked once by hand.
