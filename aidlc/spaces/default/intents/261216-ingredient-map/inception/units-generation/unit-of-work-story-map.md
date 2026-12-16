# Requirement-to-Unit Map — Concern-to-ingredient map (B2)

No user stories were produced for this work, so rows are keyed by the functional sub-requirements in `inception/requirements-analysis/requirements.md`. Units come from `unit-of-work.md`; the design they implement is in `inception/domain-design/components.md`.

| Requirement | Unit ID | Directory |
|---|---|---|
| FR1.1 | U1 | u1-ingredient-vocabulary |
| FR1.2 | U1 | u1-ingredient-vocabulary |
| FR1.3 | U1 | u1-ingredient-vocabulary |
| FR2.1 | U2 | u2-concern-map |
| FR2.2 | U2 | u2-concern-map |
| FR3.1 | U2 | u2-concern-map |
| FR3.2 | U2 | u2-concern-map |
| FR4.1 | U2 | u2-concern-map |
| FR4.2 | U2 | u2-concern-map |
| FR5.1 | U2 | u2-concern-map |
| FR5.2 | U2 | u2-concern-map |
| FR5.3 | U2 | u2-concern-map |
| FR6.1 | U2 | u2-concern-map |
| FR6.2 | U2 | u2-concern-map |
| FR6.3 | U2 | u2-concern-map |
| FR7.1 | U1 | u1-ingredient-vocabulary |
| FR7.2 | U1 | u1-ingredient-vocabulary |
| FR7.3 | U1 | u1-ingredient-vocabulary |
| FR7.4 | U1 | u1-ingredient-vocabulary |
| FR7.5 | U1 | u1-ingredient-vocabulary |
| FR8.1 | U1 | u1-ingredient-vocabulary |

Reached through: interface (the callers are other modules: the matching functions B3 and the catalogue validator B1).

## Cross-cutting rows

- NFR1–NFR5 (purity, determinism, tests first, build health, type safety) apply to both U1 and U2.

## Implementation order within each unit

- **U1:** write the U1 tests (ID list, `isIngredientId()`, lookup cases from FR7.2–FR7.5) → see them fail → ID list and type → synonym table → normalisation and lookup → unreviewed marker → tests pass.
- **U2:** write the U2 tests (tables, FR3.2, FR4.2, FR5.2 and FR6.3 examples) → see them fail → concern list and type → look-for and avoid tables → `avoid()` → `lookFor()` → tests pass.

## Coverage verification

All 21 functional sub-requirements are assigned; U1 has 9 rows and U2 has 12.
