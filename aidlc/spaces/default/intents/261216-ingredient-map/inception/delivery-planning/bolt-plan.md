# Bolt Plan — Concern-to-ingredient map (B2)

A **Bolt** is one build pass over a piece of the work, ending in something that runs. This plan has one Bolt. It holds both Units of Work: `u1-ingredient-vocabulary` and `u2-concern-map`. Sources: the answers in `delivery-planning-questions.md` (Q1 A, Q3 A), `requirements.md` (the requirements FR1 to FR8 and NFR1 to NFR5), `components.md` (the one component, `IngredientMap`), `unit-of-work.md`, `unit-of-work-dependency.md`, `contract-summary.md` and the team practices.

## Bolt 1 — Ingredient map module (U1, then U2)

| Field | Value |
|---|---|
| Units | `u1-ingredient-vocabulary`, then `u2-concern-map` (order forced by the dependency graph) |
| Walking skeleton | No. B2 is one module plus its test file, so the team skips the separate slice (team practices, Walking Skeleton). No skeleton checkpoint. |
| Builder | The AI developer agent, with Mahantha reviewing (see `team-allocation.md`) |
| Files touched | `lib/ingredientMap.ts`, `__tests__/ingredientMap.test.ts` |
| Method | Test-first: write the `node:test` cases, see them fail, then implement (team practices, Testing Posture, B2 is a pure rules module) |

### Definition of Done

- U1: the 34 canonical IDs as an exported list and type (FR1.1, FR1.2); `isIngredientId()` (FR1.3); the name-to-ID lookup with normalisation, synonym table and best-guess fallback (FR7.1, FR7.2, FR7.3, FR7.4, FR7.5); the unreviewed marker naming its sources (FR8.1).
- U2: the nine concern values come from B1's `lib/catalogue.ts` and are not redefined here (contract C4, which replaces the "define and export" part of FR2.1); exhaustive per-concern tables keyed by that type (FR2.2); the look-for table (FR3.1, FR3.2) and avoid table (FR4.1, FR4.2); `lookFor()` with avoid wins (FR5.1, FR5.2, FR5.3); `avoid()` with the fragrance rule (FR6.1, FR6.2, FR6.3).
- Every table value passes `isIngredientId()`; every returned list is sorted and free of duplicates (NFR2).
- `npm test && npm run lint && npm run build` pass after each Unit, and the existing tests stay green (NFR4). No new dependencies, no I/O (NFR1). Strict-mode types with exhaustive tables (NFR5). Tests cover each function with a happy path and two edge cases (NFR3).
- The contracts C1 to C4 in `contract-summary.md` hold, including `toIngredientId()` resolving the catalogue's INCI names.

### Confidence hypothesis

Shipping this Bolt proves that B3 can pass every catalogue ingredient name through `toIngredientId()` and compare the result with `lookFor()` and `avoid()` without further mapping code, and that the avoid-wins and fragrance rules hold for every concern.

### Expected demo

Run `npm test`: the new `ingredientMap` tests pass alongside the 18 existing ones. A short call such as `avoid(['acne'], ['redness'])` returns a sorted list that includes `fragrance`.

## Requirement coverage

| Requirement | Unit | Bolt |
|---|---|---|
| FR1.1, FR1.2, FR1.3 | U1 | 1 |
| FR7.1, FR7.2, FR7.3, FR7.4, FR7.5 | U1 | 1 |
| FR8.1 | U1 | 1 |
| FR2.1, FR2.2 | U2 | 1 |
| FR3.1, FR3.2, FR4.1, FR4.2 | U2 | 1 |
| FR5.1, FR5.2, FR5.3, FR6.1, FR6.2, FR6.3 | U2 | 1 |

## Open choices for the Construction stage

- Walk order and checkpoints use the recorded defaults (unit-major, serial). The Construction verification command is set at the end of this stage.
