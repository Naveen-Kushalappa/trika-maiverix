# Contract Summary — Concern-to-ingredient map (B2)

Sources: `inception/units-generation/unit-of-work.md` and `unit-of-work-dependency.md`, `inception/domain-design/components.md`, `inception/requirements-analysis/requirements.md`, the answers in `contract-design-questions.md`, and B1's merged `lib/catalogue.ts` and `data/catalogue.json` (PR #2).

## Contracts

| # | Provider Unit | Consumer | Mechanism | Owner |
|---|---|---|---|---|
| C1 | u1-ingredient-vocabulary | u2-concern-map | shared TypeScript module (same file) | u1 |
| C2 | u1-ingredient-vocabulary | External: B1 catalogue validator, B3 matching functions | TypeScript import from `lib/ingredientMap.ts` | u1 |
| C3 | u2-concern-map | External: B3 matching functions | TypeScript import from `lib/ingredientMap.ts` | u2 |
| C4 | B1 `lib/catalogue.ts` (already merged) | u2-concern-map | TypeScript type and value import | B1 (Jayaprakash) |

## C1 and C2 — ingredient vocabulary

```yaml
module: lib/ingredientMap.ts
exports:
  INGREDIENT_IDS: "readonly IngredientId[]  # the 34 IDs of requirements FR1.1"
  IngredientId: "type: union of INGREDIENT_IDS"
  isIngredientId: "(value: string) => value is IngredientId"
  toIngredientId: "(name: string) => string"
  INGREDIENT_MAP_REVIEWED: "false until the BA/HR/PM owners verify the lists"
  INGREDIENT_MAP_SOURCES: "readonly string[]  # source files and versions"
toIngredientId:
  normalise: ignore letter case, extra spaces and punctuation (underscores included)
  order:
    - synonym table, whole normalised name (bracketed notes kept)
    - synonym table, name with bracketed notes removed
    - best-guess snake_case of the name without bracketed notes
  errors: never throws; an empty or punctuation-only name returns ""
  note: the result may not be canonical; check it with isIngredientId
```

## C3 — concern map

```yaml
module: lib/ingredientMap.ts
exports:
  SensitivityFlag: "'redness' | 'irritation' | 'none'"
  LOOK_FOR: "Readonly<Record<ConcernType, readonly IngredientId[]>>  # requirements FR3"
  AVOID: "Readonly<Record<ConcernType, readonly IngredientId[]>>  # requirements FR4"
  lookFor: "(concerns: readonly ConcernType[]) => IngredientId[]"
  avoid: "(concerns: readonly ConcernType[], sensitivityFlags: readonly SensitivityFlag[]) => IngredientId[]"
rules:
  - returned arrays are new, sorted alphabetically and free of duplicates
  - duplicate inputs have no extra effect
  - lookFor never returns an ID that avoid() would return for the same concerns, and may return a short or empty list
  - avoid adds fragrance when flags contain redness or irritation; none is ignored
  - no function throws or performs I/O
```

## C4 — concern type from the catalogue module

```yaml
module: lib/catalogue.ts
imports:
  CONCERN_TYPES: "readonly ['acne','dark_spots','pigmentation','enlarged_pores','dryness','oiliness','fine_lines','redness','dark_circles']"
  ConcernType: "(typeof CONCERN_TYPES)[number]"
```

This replaces ADR-003 and the "define and export" part of requirement FR2.1: B2 does not define its own concern type or list. FR2.2 (exhaustive per-concern tables) is unchanged, keyed by `ConcernType`.

## Rule for B3: catalogue names

`data/catalogue.json` stores INCI-style names. B3 MUST pass every `key_ingredients` and `all_ingredients` entry through `toIngredientId()` before comparing it with `lookFor()` or `avoid()` results.

- The synonym table includes the catalogue's names, for example `ceramide_np` → `ceramides` and `parfum` → `fragrance`.
- Names with no canonical concept (`aqua`, `dimethicone`, `titanium_dioxide`, `zinc_oxide`) stay non-canonical and match nothing.

## Contract ownership rules

- Mahantha owns C1–C3.
- Additive changes (new IDs, synonyms, exports) need only a normal PR.
- Removing or renaming an export or an ID needs agreement from Mahantha (B3) and Jayaprakash (B1) in the team channel first.
- Consumers must not depend on the order of `INGREDIENT_IDS` or on a best-guess string for an unknown name.

## Open questions

| Contract | Question | Blocks |
|---|---|---|
| C2 | A catalogue ingredient with an unknown name (for example a new fragrance compound) is not caught by the avoid filter. Should B1's validator warn on names `toIngredientId()` cannot resolve? | B1 follow-up, not U1 or U2 |
| C3 | The lists are unreviewed by the BA/HR/PM owners. | neither unit |
