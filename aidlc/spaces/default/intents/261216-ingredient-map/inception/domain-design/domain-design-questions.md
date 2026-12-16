# Domain Design Questions — Concern-to-ingredient map (B2)

Everything else in the design follows from the approved requirements (FR1–FR8). One boundary choice is open.

## Q1. [Architect] Should the ingredient vocabulary be its own module, separate from the concern map?

The requirements give the module two jobs: (1) the ingredient vocabulary — the 34 canonical IDs, the synonym table, the name lookup and `isIngredientId()` (FR1, FR7); and (2) the concern map — the concern type, the per-concern look-for and avoid tables, and `lookFor()`/`avoid()` (FR2–FR6). The catalogue validator (B1) needs only the first job; the matching functions (B3) need both.

A. One module, `lib/ingredientMap.ts`, holding both jobs (what the task description names). Simplest; B1 imports the vocabulary from it. Easy to split later.
B. Two modules: `lib/ingredients.ts` (vocabulary, synonyms, lookup) and `lib/ingredientMap.ts` (concern map, which imports the vocabulary). B1 depends only on the vocabulary, and the two change for different reasons (new spellings vs. dermatology review), but it adds a file and a test file to the PR.
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- One new component, `IngredientMap` in `lib/ingredientMap.ts`, owns both the ingredient vocabulary (34 canonical IDs, synonym table, name lookup, `isIngredientId()`) and the concern map (concern type, look-for and avoid tables, `lookFor()`, `avoid()`) (Q1)
- It depends on no other component; the matching functions (B3) and the catalogue validator (B1) will call it
- It can be split into a separate vocabulary module later if B1 needs it on its own

- Looks correct
- Request changes

[Answer]: Looks correct
