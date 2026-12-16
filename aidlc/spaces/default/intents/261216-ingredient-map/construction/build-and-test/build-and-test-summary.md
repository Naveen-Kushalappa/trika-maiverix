# Build and Test Summary — Concern-to-ingredient map (B2)

## Overall status

Build passes, all 50 tests pass, lint reports 0 errors. Every applicable target is Met. Commands were run on 2026-12-16 from the workspace root; details are in `test-results.md`.

## Test type inventory

| Type | File | Status |
|---|---|---|
| Unit tests, u1 and u2 (22 cases, shared file) | `__tests__/ingredientMap.test.ts` (see each Unit's `unit-test-instructions.md`) | Run, 22 of 22 pass |
| Integration checks (u1 to u2, B1 to B2) | same file (`integration-test-instructions.md`) | Run as part of the file, pass |
| Whole suite | `npm test` | Run, 50 of 50 pass |
| Performance, security (Comprehensive only) | not generated | Standard strategy; no numeric performance target was set |

## Coverage expectations

No line-coverage figure is measured: the team waived the 80% floor for this hackathon and the project has no coverage tool. Both Units' functions, both tables and every skip path have tests.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1-purity | requirements.md NFR1; both Units' security-requirements (NFR1.1 to NFR1.4) | No I/O, no new dependency, never throws on any input | `lib/ingredientMap.ts` imports only `./catalogue.ts`; edge-input tests pass; B2 added no dependency | `__tests__/ingredientMap.test.ts` edge cases; reviewers' probes on both Units | build-and-test | Met |
| NFR2-determinism | requirements.md NFR2; NFR2.1 to NFR2.3 | Same input same output; sorted, unique, fresh results; frozen tables | Tests call each function twice, check sort and uniqueness, and check frozen lists | `npm test` output, 50 of 50 | build-and-test | Met |
| NFR3-tests-first | requirements.md NFR3; NFR3.1, NFR3.2 | Tests written first, seen failing, run in `npm test` | Red runs recorded for u1 (module not found) and u2 (10 of 22 failing) | Each Unit's `code-summary.md`; `npm test` | build-and-test | Met |
| NFR4-build-health | requirements.md NFR4; NFR4.1 | `npm test && npm run lint && npm run build` pass; earlier tests stay green | Exit 0: 50 of 50 tests, 0 lint errors (9 warnings in another task's test file), build compiled | Checkpoint proof for both Units; commands re-run in this stage | build-and-test | Met |
| NFR5-type-safety | requirements.md NFR5; NFR5.1 | Strict-mode types; exhaustive per-concern tables | The build's TypeScript pass succeeds with `Record<ConcernType, readonly IngredientId[]>` tables | `npm run build` output | build-and-test | Met |
| COV-floor | Testing Contract scope floor (80% lines), waived by `team.md` Testing Posture (Q8) | No minimum | Waived by the team; no coverage tool in the project | `team.md` | n/a | N/A (waived by the team) |
| CI-before-merge | Testing Contract: run the selected tests in CI before merge | Tests run in CI | CI Pipeline runs later in this plan and sets this up | `aidlc-state.md` lists `ci-pipeline` ahead | ci-pipeline | N/A (CI Pipeline, later in this plan, sets up CI to run these tests before merge) |

## Readiness

- Build-ready: yes.
- Test-ready: yes; the suite runs with `npm test`.
- Deployment-ready: not assessed here. Deployment is an open point in the team practices.

## Known limitations and outstanding items

- The look-for and avoid lists and the synonym table are unreviewed by the BA/HR/PM owners (marker `INGREDIENT_MAP_REVIEWED` is `false`).
- Reviewer minors left open: the exported synonym list is not frozen; names with percentages such as "Salicylic Acid 2%" give a non-canonical best guess; the catalogue test falls back to an inline list if `data/catalogue.json` cannot be read; "never throws" does not hold for a Proxy-wrapped array.
- Contract review findings R-01 and R-02 (fragrance-free flag, unknown future catalogue names) are for B3 and B5.
- No browser behaviour is involved.
- The earlier plan text says "18 existing tests"; the suite had 28 before B2 and has 50 now.
