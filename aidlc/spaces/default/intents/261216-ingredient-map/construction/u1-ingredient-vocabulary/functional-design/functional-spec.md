# Functional Spec — u1-ingredient-vocabulary

Unit: the shared ingredient vocabulary part of `IngredientMap` in `lib/ingredientMap.ts` (library, no UI). Inputs: `requirements.md` (FR1, FR7, FR8, NFR1 to NFR5), `components.md`, `unit-of-work.md`, `contract-summary.md` (C1, C2), and answers Q1 and Q2 in `functional-design-questions.md`. No `stories.md` exists for this work.

## Workflows

### W1. Check an ID (`isIngredientId`)

1. Receive a string.
2. Return true if it is exactly one of the 34 canonical IDs (BR1.3), else false. Never throws.

### W2. Turn a name into an ID (`toIngredientId`)

1. Receive an ingredient name from the catalogue or a person.
2. Normalise it: lower-case, punctuation and underscores to single spaces, collapse spaces, trim (BR2.1).
3. If the result is empty, return `""` (BR2.4).
4. If the normalised whole name (bracketed notes kept) is in the synonym table, return that ID (BR2.2).
5. Otherwise remove bracketed notes, normalise again and look that up; if found, return the ID.
6. Otherwise return the best guess: the note-free name with spaces replaced by underscores (BR2.4). It may not be canonical; the caller checks with `isIngredientId`.

Worked examples:

| Input | Result | Step |
|---|---|---|
| `Salicylic Acid (BHA)` | `salicylic_acid` | 4 or 5 |
| `SALICYLIC-ACID` | `salicylic_acid` | 4 |
| `ceramide_np` | `ceramides` | 4 |
| `salicylic_acid` | `salicylic_acid` | 4 (BR2.3) |
| `Zinc Oxide (Mineral SPF)` | `zinc_oxide` (not canonical) | 6 |
| `aqua` | `aqua` (not canonical) | 6 |
| `  ` or `---` | `""` | 3 |

### W3. Read the marker

1. The exported `INGREDIENT_MAP_REVIEWED` is `false` and `INGREDIENT_MAP_SOURCES` names the three sources (BR3.1).

## State machines

None. The module holds only constants; no entity changes state.

## Entity relationships (derived from `entities.md`)

```mermaid
erDiagram
  Ingredient ||--o{ SynonymEntry : "is named by"
```
<!-- Text fallback: one Ingredient is named by many SynonymEntry rows; each SynonymEntry points at exactly one Ingredient. ReviewMarker stands alone. -->

## Rules summary (derived from `rules.md`)

BR1.1 to BR1.3 fix the 34 IDs and the check; BR2.1 to BR2.6 define normalisation, lookup order, self-resolution, the best-guess fallback and the table contents; BR3.1 is the unreviewed marker; BR4.1 is purity.

## Test boundaries (for Code Generation)

Test-first in `__tests__/ingredientMap.test.ts` (team practice for B2). Cover: the 34 IDs exactly and once; `isIngredientId` true for each and false for `aqua`, `""` and a wrong-case ID; every ID resolves to itself; each example in FR7.2 to FR7.4 and each name in `data/catalogue.json`; punctuation and case cases; empty and punctuation-only input; the best-guess result; no duplicate table names; the marker values.

## Decisions taken here

- Punctuation and underscores become a space (Q1), so synonyms are stored in their spaced form.
- The synonym table is built now from the requirements' examples, the catalogue's names and standard INCI and common names, and stays unreviewed (Q2). The two source JSON files are not in the repository; anything they hold that is missing is added later by a normal PR (an additive change under the contract).
