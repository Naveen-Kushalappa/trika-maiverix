# Entities — u2-concern-map

Sources: `requirements.md` (FR2 to FR6), `components.md` (entity `Concern`), `contract-summary.md` (C3, C4), `u1`'s `Ingredient` (read-only here), and answer Q1 (value import from `lib/catalogue.ts`).

Contract C4 replaces the "define and export" part of FR2.1 and ADR-003: the concern type and list come from B1's `lib/catalogue.ts`; this Unit does not define a second list.

```yaml
entities:
  - name: Concern
    description: One of the nine skin concerns of the analysis contract (SPEC section 8). Owns its look-for and avoid lists of ingredient IDs.
    attributes:
      - name: type
        type: string
        required: true
        unique: true
        allowed_values: [acne, dark_spots, pigmentation, enlarged_pores, dryness, oiliness, fine_lines, redness, dark_circles]
        constraints: imported from lib/catalogue.ts (CONCERN_TYPES); never redefined here
      - name: lookFor
        type: list of Ingredient.id
        required: true
        constraints: every ID passes isIngredientId; no duplicates; never contains adapalene or hydroquinone; may be empty only where the requirements allow
      - name: avoid
        type: list of Ingredient.id
        required: true
        constraints: every ID passes isIngredientId; no duplicates; may be empty (fine_lines, dark_circles)
    entity_constraints:
      - Both tables have a row for every one of the nine concern types, so a missing concern is a compile error (FR2.2).
    relationships:
      - target: Ingredient
        cardinality: many-to-many
        direction: Concern to Ingredient (by id, owned by u1-ingredient-vocabulary)
  - name: SensitivityFlag
    description: A SPEC section 8 sensitivity flag passed to avoid().
    attributes:
      - name: value
        type: string
        required: true
        allowed_values: [redness, irritation, none]
    relationships: []
```

## Table contents (source of truth for the tables, from FR3 and FR4)

| Concern | Look for | Avoid |
|---|---|---|
| `acne` | `azelaic_acid`, `benzoyl_peroxide`, `niacinamide`, `salicylic_acid` | `fragrance`, `heavy_occlusives` |
| `dark_spots` | `alpha_arbutin`, `niacinamide`, `tranexamic_acid`, `vitamin_c` | `fragrance` |
| `pigmentation` | `alpha_arbutin`, `azelaic_acid`, `kojic_acid`, `niacinamide`, `tranexamic_acid`, `vitamin_c` | `fragrance` |
| `enlarged_pores` | `niacinamide`, `salicylic_acid`, `zinc_pca` | `heavy_occlusives` |
| `dryness` | `ceramides`, `glycerin`, `hyaluronic_acid`, `squalane` | `benzoyl_peroxide`, `clay`, `glycolic_acid`, `retinal`, `retinol`, `salicylic_acid`, `sulfur` |
| `oiliness` | `niacinamide`, `salicylic_acid`, `zinc_pca` | `heavy_occlusives` |
| `fine_lines` | `peptides`, `retinol`, `vitamin_c` | (none) |
| `redness` | `azelaic_acid`, `centella`, `panthenol` | `adapalene`, `benzoyl_peroxide`, `fragrance`, `glycolic_acid`, `hydroquinone`, `kojic_acid`, `lactic_acid`, `retinal`, `retinol`, `tea_tree_oil`, `vitamin_c` |
| `dark_circles` | `caffeine`, `vitamin_c` | (none) |

Summary: nine concerns, each with a fixed look-for and avoid list of canonical ingredient IDs. Nothing is stored at run time; both tables are constants.
