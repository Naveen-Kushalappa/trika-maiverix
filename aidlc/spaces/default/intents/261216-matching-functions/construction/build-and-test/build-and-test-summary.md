# Build and Test Summary — Matching functions (B3)

## Overall status

Build passes, all 65 tests pass, lint reports 0 errors. Every applicable target is Met. Commands were run on 2026-12-16 from the workspace root; details are in `test-results.md`.

## Test type inventory

| Type | File | Status |
|---|---|---|
| Unit tests (15, one or two per requirement group) | `__tests__/recommend.test.ts` | Run, 15 of 15 pass |
| T4 checks on the real 44-product catalogue (SPEC §13) | same file | Run, pass |
| Whole suite | `npm test` | Run, 65 of 65 pass |
| Integration, performance, security instruction files | not generated | Minimal strategy generates none; the module is pure with no boundary of its own |

## Coverage expectations

No line-coverage figure is measured: the team waived the 80% floor for this hackathon and the project has no coverage tool. Every exported function and every rule FR1 to FR4 has a test.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| NFR1-purity | requirements.md NFR1 | No I/O, no AI call, no new dependency; catalogue passed in | `lib/recommend.ts` imports only `./catalogue.ts` and `./ingredientMap.ts`; `package.json` unchanged by B3 | Read of the module; `git status` shows only the two new files | build-and-test | Met |
| NFR2-determinism | requirements.md NFR2 | Same input same output; inputs unchanged; no throw on empty or unknown input | Tests check repeat calls, unchanged inputs and empty and unknown values | `__tests__/recommend.test.ts`, `npm test` 65 of 65 | build-and-test | Met |
| NFR3-tests-first-T4 | requirements.md NFR3; SPEC §13 T4 | Tests first, covering no avoided ingredient, sunscreen always, tier respected | Red run 15 of 15 failing before the module existed; T4 tests pass on the real catalogue | `code-summary.md` (Red run), `npm test` | build-and-test | Met |
| NFR4-build-health | requirements.md NFR4 | `npm test && npm run lint && npm run build` pass; earlier tests green | Exit 0: 65 of 65 tests, 0 lint errors, build compiled | Commands re-run in this stage | build-and-test | Met |
| NFR5-type-safety | requirements.md NFR5 | Strict mode, named exports, no React or Next.js imports in `lib/` | The build's TypeScript pass succeeds; the module has no default export or framework import | `npm run build` output | build-and-test | Met |
| COV-floor | Testing Contract (express adds no floor); `team.md` waives 80% (Q8) | No minimum | Waived; no coverage tool in the project | `team.md` | n/a | N/A (waived by the team) |
| CI-before-merge | Memory note: tests run in CI before merge | Tests run in CI | Applies only when the plan runs CI Pipeline; the express plan has none | `aidlc-state.md` | n/a | N/A (the plan runs no CI Pipeline) |

## Readiness

- Build-ready: yes. Test-ready: yes (`npm test`). Deployment-ready: not assessed; deployment is an open team point.

## Known limitations and outstanding items

- Product choice is only as good as B2's unreviewed ingredient lists and the catalogue's illustrative ingredient lists (see `data/CATALOGUE_NOTES.md`).
- No catalogue product spells out `fragrance` in `all_ingredients`, so the fragrance rule works through `fragrance_free` (R-01).
- Catalogue names with no ingredient concept (`peptide_complex`, `shea_butter`, others) are invisible to the avoid filter until the owners decide on synonyms (B2 finding R-02).
- The premium tier has one product per step, so a premium user's picks usually come back with `outside_budget: true`.
- `pickByStep` expects candidates that are not filtered by tier; a caller that passes tier-filtered candidates gets no relaxing (documented in the function's comment).
- The input type is a local mirror of SPEC §8 until A1's `lib/contract.ts` lands.
