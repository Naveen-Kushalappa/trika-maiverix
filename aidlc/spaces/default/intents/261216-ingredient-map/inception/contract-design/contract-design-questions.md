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
| `SensitivityFlag` | type | `'redness' \| 'irritation' \| 'none'` | U2 |
| `LOOK_FOR` | constant | `Readonly<Record<ConcernType, readonly IngredientId[]>>` | U2 |
| `AVOID` | constant | `Readonly<Record<ConcernType, readonly IngredientId[]>>` | U2 |
| `lookFor` | function | `(concerns: readonly ConcernType[]) => IngredientId[]` | U2 |
| `avoid` | function | `(concerns: readonly ConcernType[], sensitivityFlags: readonly SensitivityFlag[]) => IngredientId[]` | U2 |

Update after merging `main` (B1, PR #2): `lib/catalogue.ts` already exports `CONCERN_TYPES` and `ConcernType` with the nine SPEC §8 values. This module imports them from there instead of defining its own `Concern` type, which replaces ADR-003 and requirement FR2.1's "define it here" (11 exports instead of 13).

A. Yes, use this list
B. Use this list, but do not export the raw `LOOK_FOR` and `AVOID` tables (callers use only `lookFor()` and `avoid()`)
C. Use this list, but name the lookup `ingredientIdFor` instead of `toIngredientId`
X. Other (please specify)

[Answer]: A

## Q2. [Architect] In what order does `toIngredientId()` try a name?

Example: "Ethyl Ascorbic Acid (Vitamin C Derivative)" and "Petrolatum (full face)" are in the synonym table with their bracketed notes.

A. (1) the synonym table on the whole normalised name; (2) the synonym table on the name with bracketed notes removed; (3) a best-guess snake_case of the name without bracketed notes
B. Remove bracketed notes first, then check the synonym table, then best guess
X. Other (please specify)

[Answer]: A

## Q3. [Architect] How is the `none` sensitivity flag treated?

SPEC §8 allows `none`, and a list could contain `['none', 'redness']`.

A. `none` is ignored; fragrance is added whenever `redness` or `irritation` is also in the list
B. `none` overrides everything: no fragrance is added if `none` is present
X. Other (please specify)

[Answer]: A (changed from B by Q6)

## Q4. [Tech lead] How are changes to this API agreed after it is merged?

A. Additive changes (new IDs, synonyms, exports) need only a normal PR; removing or renaming an export or ID needs agreement from the B3 owner (Mahantha) and the B1 owner (Jayaprakash) in the team channel first
B. Any change needs only a normal PR
X. Other (please specify)

[Answer]: A

## Q5. [Architect] How do catalogue ingredient names meet the canonical IDs?

The merged `data/catalogue.json` (B1) lists ingredients at INCI level: `ceramide_np`, `zinc_oxide`, `titanium_dioxide`, `aqua`, `dimethicone`. The canonical IDs are the guide's 34 concepts (`ceramides`, …). If B3 compared `all_ingredients` directly against `avoid()`, a product with `parfum` or `ceramide_np` would not match `fragrance` or `ceramides`.

A. Contract rule: B3 passes every catalogue `key_ingredients` and `all_ingredients` entry through `toIngredientId()` before comparing; the synonym table includes the catalogue's INCI-style names (for example `ceramide_np` → `ceramides`, `parfum` → `fragrance`), and names with no concept (`aqua`, `zinc_oxide`) simply stay non-canonical
B. Ask B1 to store canonical concept IDs in the catalogue instead of INCI names
X. Other (please specify)

[Answer]: A

## Q6. [Product owner] Q3 conflicts with an approved requirement. Which should win?

Requirement FR6.3 (approved) and SPEC §10 say fragrance is added whenever the flags contain `redness` or `irritation`. With "`none` overrides" (Q3 B), a list like `['none', 'redness']` would leave fragrance off for a user who has redness, so a fragranced product could be recommended to them.

A. Keep FR6.3: any `redness` or `irritation` adds fragrance; `none` only matters when it is the only flag (this changes Q3 to A)
B. Keep "`none` overrides" and record it as a change to FR6.3
C. Treat a list that mixes `none` with another flag as invalid input: `avoid()` throws an error naming the flags
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Exports of `lib/ingredientMap.ts` (11): `INGREDIENT_IDS`, `IngredientId`, `isIngredientId`, `toIngredientId`, `INGREDIENT_MAP_REVIEWED`, `INGREDIENT_MAP_SOURCES` (U1); `SensitivityFlag`, `LOOK_FOR`, `AVOID`, `lookFor`, `avoid` (U2). `ConcernType` and `CONCERN_TYPES` are imported from B1's `lib/catalogue.ts`, not redefined (Q1)
- `toIngredientId()` tries the synonym table on the whole normalised name, then on the name without bracketed notes, then returns a best-guess snake_case (Q2)
- `none` is ignored; any `redness` or `irritation` adds fragrance, as approved in FR6.3 (Q3, Q6)
- Additive changes need only a normal PR; removing or renaming an export or ID needs agreement from Mahantha (B3) and Jayaprakash (B1) in the team channel first (Q4)
- B3 passes every catalogue `key_ingredients` and `all_ingredients` entry through `toIngredientId()` before comparing; the synonym table covers the catalogue's INCI-style names (`ceramide_np` → `ceramides`, `parfum` → `fragrance`) (Q5)

- Looks correct
- Request changes

[Answer]: Looks correct
