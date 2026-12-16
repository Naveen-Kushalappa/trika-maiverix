# Cross-Unit Traceability — Concern-to-ingredient map (B2)

**Verdict: PASS.** Every requirement is built by a Unit, and nothing is uncovered or handed off unbuilt. Source: `aidlc engine sensor-traceability --stage build-and-test`, run 2026-12-16.

| Requirement | Owning Unit | Target file |
|---|---|---|
| FR1.1, FR1.2, FR1.3 | u1-ingredient-vocabulary | `lib/ingredientMap.ts` |
| FR7.1, FR7.2, FR7.3, FR7.4, FR7.5 | u1-ingredient-vocabulary | `lib/ingredientMap.ts` |
| FR8.1 | u1-ingredient-vocabulary | `lib/ingredientMap.ts` |
| FR2.1, FR2.2 | u2-concern-map | `lib/ingredientMap.ts` |
| FR3.1, FR3.2, FR4.1, FR4.2 | u2-concern-map | `lib/ingredientMap.ts` |
| FR5.1, FR5.2, FR5.3, FR6.1, FR6.2, FR6.3 | u2-concern-map | `lib/ingredientMap.ts` |

| Non-functional requirement | Covered through |
|---|---|
| NFR1 purity | u1 NFR1.1 to NFR1.4; u2 NFR1.1 to NFR1.4 |
| NFR2 determinism | u1 NFR2.1, NFR2.2; u2 NFR2.1 to NFR2.3 |
| NFR3 tests first | u1 NFR3.1, NFR3.2; u2 NFR3.1, NFR3.2 |
| NFR4 build health | u1 NFR4.1; u2 NFR4.1 |
| NFR5 type safety | u1 NFR5.1; u2 NFR5.1 |

Uncovered elements: none. Handed off between Units: none.

Note: FR2.1's "define and export the concern list" wording was superseded by contract C4 (the list comes from `lib/catalogue.ts`); the requirement is covered by u2 through that import.
