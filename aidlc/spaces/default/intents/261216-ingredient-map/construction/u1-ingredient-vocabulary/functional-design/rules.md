# Business Rules — u1-ingredient-vocabulary

```yaml
rules:
  - id: BR1.1
    statement: The canonical ID set is exactly the 34 IDs of ingredient_guide.json.
    category: constraint
    applies_to: Ingredient.id
    trigger: module load
    logic: IF the exported ID list is read THEN it holds exactly the 34 IDs of FR1.1, each once.
    violation: a test fails on a missing, extra or duplicate ID
    source: FR1.1
  - id: BR1.2
    statement: The ID list and its type are exported together, so the type is the union of the list.
    category: constraint
    applies_to: Ingredient.id
    trigger: compile
    logic: IF code outside the module needs an ingredient ID type THEN it imports the exported type derived from the exported list.
    violation: a type error at build
    source: FR1.2
  - id: BR1.3
    statement: isIngredientId(value) is true only for a canonical ID.
    category: validation
    applies_to: Ingredient.id
    trigger: call
    logic: IF value is exactly one of the 34 IDs (case-sensitive) THEN true, ELSE false; a non-canonical but plausible string such as aqua is false.
    violation: not applicable; it never throws
    source: FR1.3
  - id: BR2.1
    statement: Names are normalised the same way for every lookup.
    category: calculation
    applies_to: toIngredientId input
    trigger: call
    logic: IF a name is given THEN lower-case it, replace each run of punctuation and underscores with one space, collapse repeated spaces, and trim. Bracketed notes stay in the first pass and are removed in the second (BR2.2).
    violation: not applicable
    source: FR7.2, answer Q1 (punctuation becomes a space)
  - id: BR2.2
    statement: Lookup order is whole name, then name without bracketed notes, then best guess.
    category: policy
    applies_to: toIngredientId
    trigger: call
    logic: IF the normalised whole name is in the synonym table THEN return its ID; ELSE IF the name with bracketed notes removed, then normalised, is in the table THEN return that ID; ELSE return the best guess (BR2.4).
    violation: not applicable
    source: FR7.1, FR7.2, contract C1
  - id: BR2.3
    statement: Every canonical ID resolves to itself.
    category: constraint
    applies_to: toIngredientId
    trigger: call
    logic: IF the input is a canonical ID (for example salicylic_acid) THEN the result equals the input, because the table holds each ID's own normalised form.
    violation: a test fails for any of the 34 IDs
    source: FR7.2, review finding R-06
  - id: BR2.4
    statement: An unknown name gets a best-guess snake_case string, which may not be canonical.
    category: policy
    applies_to: toIngredientId
    trigger: call
    logic: IF no synonym matches THEN return the name without bracketed notes, normalised, with spaces replaced by underscores (Zinc Oxide (Mineral SPF) gives zinc_oxide). IF the name is empty or only punctuation THEN return the empty string. Callers check the result with isIngredientId.
    violation: never throws
    source: FR7.5, contract C1
  - id: BR2.5
    statement: The synonym table covers the known names and maps each to one ID.
    category: constraint
    applies_to: SynonymEntry
    trigger: module load
    logic: IF a name is written in the requirements (FR7.3, FR7.4 examples) or appears in data/catalogue.json THEN it resolves as the requirement says, for example Niacinamide (Vitamin B3) to niacinamide, Ceramide NP to ceramides, Parfum to fragrance, Retinaldehyde to retinal, Sodium Hyaluronate to hyaluronic_acid, Coconut Oil to heavy_occlusives. Names with no canonical concept (aqua, dimethicone, titanium_dioxide, zinc_oxide) stay out of the table.
    violation: a test fails for any listed name
    source: FR7.3, FR7.4, contract rule for B3
  - id: BR2.6
    statement: A normalised name never maps to two different IDs.
    category: constraint
    applies_to: SynonymEntry
    trigger: module load
    logic: IF the table is built THEN every normalised name appears once.
    violation: a test checks the table for duplicate names
    source: FR7.3
  - id: BR3.1
    statement: The lists are marked unreviewed and name their sources.
    category: policy
    applies_to: ReviewMarker
    trigger: module load
    logic: IF the module is read THEN the exported reviewed flag is false and the sources list names ingredient_guide.json v2.0, ingredients.json and SPEC section 9; the module header comment says the same.
    violation: a test fails if the flag is true or a source is missing
    source: FR8.1
  - id: BR4.1
    statement: The module is pure.
    category: constraint
    applies_to: module
    trigger: import and every call
    logic: IF the module is imported or any function is called THEN it does no network, AI, file or other I/O, has no side effect at import, adds no dependency, and returns the same output for the same input.
    violation: review and build fail
    source: NFR1, NFR2
```

| Rule | Plain summary |
|---|---|
| BR1.1 to BR1.3 | 34 fixed IDs, exported with their type; `isIngredientId` is true only for them |
| BR2.1 to BR2.6 | Normalise each name (punctuation becomes a space), look it up in the table, fall back to a best guess; IDs resolve to themselves |
| BR3.1 | Unreviewed marker with sources |
| BR4.1 | Pure, deterministic module |
