# Build and Test summary — AM/PM routine

Scope express, Test Strategy Minimal, zero-Unit stage-level Code Generation. Run on 2026-12-17.

## Overall status

- Build: success (`npm run build` exit 0; `npx tsc --noEmit` exit 0).
- Tests: `npm test` exit 0, 331 tests, 331 pass, 0 fail.
- Lint: exit 0, 0 errors, 12 warnings that existed before this work.
- Traceability: PASS, 14 of 14 IDs built, 0 uncovered (`cross-unit-traceability.md`).
- Failure predicate: not triggered. Every command passed and every applicable target is `Met`.

Prerequisites: Node 22 or newer, `npm install`.

## Test type inventory

| Type | File | Notes |
|---|---|---|
| Unit (Node) | `__tests__/routine.test.ts` (7 tests) | pure rules; the real catalogue and B3 picks are used for the "only the given products" check |
| Build instructions | `build-instructions.md` | |

Minimal strategy: no integration, performance or security instruction files are generated; the routine makes no network call and holds no secret.

## Coverage expectations

The team waived the 80% line-coverage floor for this hackathon and the project has no coverage tool. The new module has a test file; the page section has none (team practice for pages) and was checked by hand.

## Target Verification Matrix

"Node" means the `node:test` run in `npm test`. "Browser pane" means the in-app browser, a real browser engine, driven by hand once.

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| BUILD-1 | build-instructions | `npm run build` exits 0 | exit 0 | `test-results.md` | build-and-test | Met |
| TYPE-1 | strict types | `npx tsc --noEmit` exits 0 | exit 0, no output | command output | build-and-test | Met |
| TEST-1 | Testing Contract | whole suite green | 331 run, 331 pass, 0 fail | `npm test` output | build-and-test | Met |
| LINT-1 | team.md | `npm run lint` 0 errors | exit 0, 0 errors | `npm run lint` output | build-and-test | Met |
| FR1 | requirements FR1.1 to FR1.5 | only given products; sunscreen morning only; night-only and morning-only actives; step order | 7 routine tests pass (Node) | `__tests__/routine.test.ts` | build-and-test | Met |
| FR2 | FR2.1 to FR2.4 | the four notes | note cases pass (Node) | `__tests__/routine.test.ts` | build-and-test | Met |
| FR3 | FR3.1, FR3.2 | cards shown only when products loaded; follow the budget choice | seen in the browser pane with a saved analysis | `test-results.md`, "Page check" | build-and-test | Met |
| NFR1 | NFR1 | no network request, no AI | module is pure and `lib/routine.ts` imports no network or provider code | `grep -n "fetch\|llm" lib/routine.ts` empty | build-and-test | Met |
| NFR2 | NFR2 | pure TypeScript, no React or Next imports | imports are `./catalogue.ts` and `./ingredientMap.ts` only; runs under `node:test` | `lib/routine.ts` header; tests pass | build-and-test | Met |
| NFR3 | NFR3 | Tailwind only, brand colours, disclaimer still visible | the section uses `bg-brand-soft`, `text-brand`, `border-surface-border`; no inline style; the page disclaimer was not changed | `app/recommendations/page.tsx` | build-and-test | Met |
| SPEC8-1 | constraint | no change to SPEC §8 or §11 | SPEC.md diff is one §15 row | `git diff --stat HEAD -- SPEC.md` | build-and-test | Met |
| SEC-1 | project rule | no key name or provider host in the client bundle | four greps over `.next/static` found nothing | `test-results.md` | build-and-test | Met |

## Readiness assessment

Build-ready: yes. Test-ready: yes. Deployment-ready: yes for this change; no environment variable or setting is needed.

## Known limitations

- The routine rules are not reviewed by a skin professional; the page says it is cosmetic guidance, not medical advice.
- The page section has no automated test (team practice) and was checked once by hand.
