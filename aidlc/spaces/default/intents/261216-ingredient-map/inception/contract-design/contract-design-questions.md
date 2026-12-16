# Contract Design Questions — Concern-to-ingredient map (B2)

Two boundaries need pinning: U2 (`u2-concern-map`) uses U1 (`u1-ingredient-vocabulary`) inside `lib/ingredientMap.ts`, and the module's exports are a public API for other tasks: the matching functions (B3) and the catalogue validator (B1). Both are TypeScript imports, so the mechanism is a shared TypeScript module; what is open is the exact surface. These also settle points the architecture review raised (export names, lookup order, the `none` flag).

## Q1. [Architect] Is this the export list?

Proposed exports of `lib/ingredientMap.ts`:

| Name | Kind | Signature / shape | Unit |
|---|---|---|---|
| `INGREDIENT_IDS` | constant | `readonly IngredientId[]` (34 IDs) | U1 |
| `IngredientId` | type | union of the 34 IDs | U1 |
| `isIngredientId` | function | `(value: string) => value is IngredientId` | U1 |
| `toIngredientId` | function | `(name: string) => string` (canonical ID, or best guess) | U1 |
| `INGREDIENT_MAP_REVIEWED` | constant | `false` until BA/HR/PM verify the lists | U1 (U2 updates its comment) |
| `INGREDIENT_MAP_SOURCES` | constant | `readonly string[]` naming the source files and versions | U1 |
| `CONCERN_TYPES` | constant | `readonly Concern[]` (the nine SPEC §8 values) | U2 |
| `Concern` | type | union of the nine values | U2 |
| `SensitivityFlag` | type | `'redness' \| 'irritation' \| 'none'` | U2 |
| `LOOK_FOR` | constant | `Readonly<Record<Concern, readonly IngredientId[]>>` | U2 |
| `AVOID` | constant | `Readonly<Record<Concern, readonly IngredientId[]>>` | U2 |
| `lookFor` | function | `(concerns: readonly Concern[]) => IngredientId[]` | U2 |
| `avoid` | function | `(concerns: readonly Concern[], sensitivityFlags: readonly SensitivityFlag[]) => IngredientId[]` | U2 |

A. Yes, use this list
B. Use this list, but do not export the raw `LOOK_FOR` and `AVOID` tables (callers use only `lookFor()` and `avoid()`)
C. Use this list, but name the lookup `ingredientIdFor` instead of `toIngredientId`
X. Other (please specify)

[Answer]:

## Q2. [Architect] In what order does `toIngredientId()` try a name?

Example: "Ethyl Ascorbic Acid (Vitamin C Derivative)" and "Petrolatum (full face)" are in the synonym table with their bracketed notes.

A. (1) the synonym table on the whole normalised name; (2) the synonym table on the name with bracketed notes removed; (3) a best-guess snake_case of the name without bracketed notes
B. Remove bracketed notes first, then check the synonym table, then best guess
X. Other (please specify)

[Answer]:

## Q3. [Architect] How is the `none` sensitivity flag treated?

SPEC §8 allows `none`, and a list could contain `['none', 'redness']`.

A. `none` is ignored; fragrance is added whenever `redness` or `irritation` is also in the list
B. `none` overrides everything: no fragrance is added if `none` is present
X. Other (please specify)

[Answer]:

## Q4. [Tech lead] How are changes to this API agreed after it is merged?

A. Additive changes (new IDs, synonyms, exports) need only a normal PR; removing or renaming an export or ID needs agreement from the B3 owner (Mahantha) and the B1 owner (Jayaprakash) in the team channel first
B. Any change needs only a normal PR
X. Other (please specify)

[Answer]:
