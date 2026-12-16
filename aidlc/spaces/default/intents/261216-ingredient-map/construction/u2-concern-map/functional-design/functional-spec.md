# Functional Spec — u2-concern-map

Unit: the concern look-for and avoid part of `IngredientMap`, added to `lib/ingredientMap.ts` after u1's vocabulary (same file and test file, ADR-001). Library, no UI. Inputs: `requirements.md` (FR2 to FR6, NFR1 to NFR5), `components.md`, `unit-of-work.md`, `contract-summary.md` (C3, C4), and answer Q1. No `stories.md` exists for this work.

Contract C4 supersedes the "define and export a concern list" wording of FR2.1, `unit-of-work.md` (U2 responsibilities), ADR-003 and the component entry (review finding R-03): this Unit imports the nine values from `lib/catalogue.ts` and defines none. Code Generation must not create a second list.

## Workflows

### W1. Look-for list (`lookFor`)

1. Receive a list of concern names.
2. Keep only the names in `CONCERN_TYPES` (BR6.2).
3. Take the union of those concerns' look-for lists, then remove every ID in the union of the same concerns' avoid lists (BR4.1).
4. Return a new, sorted, de-duplicated array (BR6.1). An empty or all-unknown input gives `[]`.

Worked examples:

| Input | Result |
|---|---|
| `['acne']` | `azelaic_acid`, `benzoyl_peroxide`, `niacinamide`, `salicylic_acid` |
| `['acne', 'redness']` | no `benzoyl_peroxide` (redness avoids it) |
| `['acne', 'dryness']` | no `salicylic_acid`, no `benzoyl_peroxide` |
| `['redness', 'dark_spots']` | `vitamin_c` is dropped (redness avoids it) |
| `[]` or `['unknown']` | `[]` |

### W2. Avoid list (`avoid`)

1. Receive a list of concern names and a list of sensitivity flags.
2. Keep only known concern names and known flags (BR6.2).
3. Take the union of the known concerns' avoid lists (BR5.1).
4. If the flags contain `redness` or `irritation`, add `fragrance` (BR5.2).
5. Return a new, sorted, de-duplicated array (BR6.1).

Worked examples: `([], ['irritation'])` gives `['fragrance']`; `(['dark_circles'], ['none'])` gives `[]`; `(['acne'], [])` gives `['fragrance', 'heavy_occlusives']`.

## State machines

None. Both tables are constants and neither function keeps state.

## Entity relationships (derived from `entities.md`)

```mermaid
erDiagram
  Concern }o--o{ Ingredient : "looks for / avoids"
```
<!-- Text fallback: each Concern has a look-for list and an avoid list of Ingredient IDs; the same Ingredient can appear for many Concerns. SensitivityFlag stands alone. -->

## Rules summary (derived from `rules.md`)

BR1.1 and BR1.2 import the concern type and require exhaustive tables; BR2.1, BR2.2, BR3.1 and BR3.2 fix the table contents; BR4.1 and BR4.2 define `lookFor` and keep it disjoint from `avoid`; BR5.1 and BR5.2 define `avoid` and the fragrance rule; BR6.1 and BR6.2 make results sorted, fresh and safe on unknown input.

## Test boundaries (for Code Generation)

Test-first in the same `__tests__/ingredientMap.test.ts`, after u1's tests. Cover: both tables have exactly the nine `CONCERN_TYPES` keys; every value is canonical; each row equals the table in `entities.md`; no look-for list holds `adapalene` or `hydroquinone`; each worked example above; `lookFor` and `avoid` never share an ID for any single concern or pair of concerns; the `none` flag and an empty flag list add nothing; duplicate and unknown concern and flag values (including `constructor`, `__proto__`); results are sorted, de-duplicated and fresh copies (editing one leaves the tables unchanged); calling twice gives the same result.

## Decisions taken here

- The concern values come from `lib/catalogue.ts` by value import, `import { CONCERN_TYPES, type ConcernType } from './catalogue.ts';` (Q1).
- Unknown concern or flag values are skipped by checking against `CONCERN_TYPES` and the three flags, never by a plain object lookup.
