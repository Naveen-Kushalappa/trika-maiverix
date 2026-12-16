# Logical Components — u1-ingredient-vocabulary

There is no deployed component: the Unit is code inside the Next.js app's `lib/ingredientMap.ts`, shared with u2-concern-map. It has no service boundary, failure domain or shared resource of its own.

| Logical component | Kind | Holds | Used by |
|---|---|---|---|
| `INGREDIENT_IDS` and `IngredientId` | constant and type | The 34 canonical IDs, frozen, read-only (NFR2.2, NFR5.1) | u2-concern-map, B3, B1 validator (future) |
| `isIngredientId` | function | The membership check (a `Set` built from the list) | u2-concern-map tests, B3 |
| Synonym table | module-private `Map` | Normalised name to ID (answer Q1; NFR1.4, NFR2.1) | `toIngredientId` only; never exported |
| `toIngredientId` | function | Normalise, look up twice, best guess | B3, B1 validator (future) |
| `INGREDIENT_MAP_REVIEWED`, `INGREDIENT_MAP_SOURCES` | constants | The unreviewed marker (BR3.1) | Anyone reading the lists |

Blast radius: a wrong table entry affects every caller's matching the same way, so changes go through a normal PR with a test (contract ownership rules in `contract-summary.md`). Nothing else can fail: no I/O, no network, no state.
