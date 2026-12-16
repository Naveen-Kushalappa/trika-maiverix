# Units Generation Questions — Concern-to-ingredient map (B2)

The approved design has one component (`IngredientMap`, ADR-001), no dependencies, no screens and no API route. It ships inside the existing Next.js app, so the deployment model and integration points are already settled; only the unit granularity is a real choice.

## Q1. [Architect] How should the work be split into units?

A. One unit, `u1-ingredient-map`, kind `library`: `lib/ingredientMap.ts` plus `__tests__/ingredientMap.test.ts`, embedded in the existing app. Following your practice for single-module tasks, there is no separate thin-slice checkpoint.
B. Two units: `u1-ingredient-vocabulary` (IDs, synonyms, lookup) and `u2-concern-map` (concern tables, `lookFor()`/`avoid()`), with u2 depending on u1. Both still live in the one file ADR-001 chose.
X. Other (please specify)

[Answer]: B

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Two units, both kind `library`, both embedded in the existing Next.js app (Q1):
  - `u1-ingredient-vocabulary` (U1): the 34 canonical IDs and type, the synonym table, the name lookup and `isIngredientId()` (FR1, FR7, FR8)
  - `u2-concern-map` (U2): the concern type and list, the look-for and avoid tables, `lookFor()` and `avoid()` (FR2–FR6)
- U2 depends on U1; both write to `lib/ingredientMap.ts` and `__tests__/ingredientMap.test.ts` (ADR-001), so they cannot be built at the same time
- No separate thin-slice checkpoint: this is a single-module task (team practice)

- Looks correct
- Request changes

[Answer]: Looks correct
