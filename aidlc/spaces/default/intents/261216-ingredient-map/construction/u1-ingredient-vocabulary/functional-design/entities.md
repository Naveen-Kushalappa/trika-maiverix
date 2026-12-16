# Entities — u1-ingredient-vocabulary

Sources: `requirements.md` (FR1, FR7, FR8), `components.md` (entity `Ingredient`), `contract-summary.md` (C1, C2). `Concern` belongs to u2-concern-map and is not modelled here.

```yaml
entities:
  - name: Ingredient
    description: One canonical skin-care ingredient concept, identified by a snake_case ID. The set is fixed at 34 and is the shared vocabulary for the catalogue and for B3.
    attributes:
      - name: id
        type: string
        required: true
        unique: true
        allowed_values: [salicylic_acid, benzoyl_peroxide, adapalene, azelaic_acid, sulfur, niacinamide, vitamin_c, alpha_arbutin, tranexamic_acid, kojic_acid, licorice_extract, hydroquinone, glycolic_acid, lactic_acid, mandelic_acid, retinol, retinal, bakuchiol, peptides, hyaluronic_acid, glycerin, ceramides, urea, squalane, panthenol, centella, colloidal_oatmeal, allantoin, zinc_pca, clay, tea_tree_oil, caffeine, fragrance, heavy_occlusives]
        constraints: exactly 34 values; snake_case; order of the list carries no meaning
      - name: synonyms
        type: list of string
        required: true
        constraints: each entry is a normalised name (lower case, single spaces, no punctuation); an entry belongs to exactly one Ingredient; includes the ID's own normalised form
    entity_constraints:
      - Every canonical ID resolves to itself through the name lookup.
      - A normalised synonym maps to at most one ingredient ID.
    relationships: []
  - name: SynonymEntry
    description: One row of the explicit name table, from a normalised name to an Ingredient ID.
    attributes:
      - name: name
        type: string
        required: true
        unique: true
        constraints: already normalised (see rules BR2.1)
      - name: ingredient_id
        type: string
        required: true
        references: Ingredient.id
    relationships:
      - target: Ingredient
        cardinality: many-to-one
        direction: SynonymEntry to Ingredient
  - name: ReviewMarker
    description: The exported flag and source list that say the lists are unreviewed.
    attributes:
      - name: reviewed
        type: boolean
        required: true
        default: false
      - name: sources
        type: list of string
        required: true
        constraints: names ingredient_guide.json v2.0, ingredients.json and SPEC section 9 at least
    relationships: []
```

Summary: the vocabulary is a fixed set of 34 ingredient IDs, a table of normalised names pointing at those IDs, and a marker saying the content has not been reviewed by the BA/HR/PM owners. Nothing is stored at run time; all three are constants.
