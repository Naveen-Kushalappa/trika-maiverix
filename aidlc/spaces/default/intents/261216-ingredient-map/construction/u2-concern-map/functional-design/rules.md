# Business Rules — u2-concern-map

```yaml
rules:
  - id: BR1.1
    statement: The concern type and list come from lib/catalogue.ts, and this Unit defines no second list.
    category: constraint
    applies_to: Concern.type
    trigger: compile and module load
    logic: IF the module needs the concern values THEN it imports CONCERN_TYPES and ConcernType with the exact line `import { CONCERN_TYPES, type ConcernType } from './catalogue.ts';` (answer Q1; contract C4; supersedes the define-and-export part of FR2.1).
    violation: a test checks the exported tables have exactly the CONCERN_TYPES keys
    source: FR2.1, contract C4
  - id: BR1.2
    statement: Both tables have exactly one row per concern, so a missing concern is a compile error.
    category: constraint
    applies_to: LOOK_FOR, AVOID
    trigger: compile
    logic: IF the tables are declared THEN each is typed Readonly<Record<ConcernType, readonly IngredientId[]>>.
    violation: type error at build
    source: FR2.2, NFR5
  - id: BR2.1
    statement: Each look-for list is exactly its row in entities.md.
    category: constraint
    applies_to: LOOK_FOR
    trigger: module load
    logic: IF LOOK_FOR[concern] is read THEN it equals the look-for column of entities.md for that concern (FR3.1), written in alphabetical order.
    violation: a test fails for any concern
    source: FR3.1
  - id: BR2.2
    statement: No look-for list contains adapalene or hydroquinone.
    category: constraint
    applies_to: LOOK_FOR
    trigger: module load
    logic: IF any LOOK_FOR list is read THEN it contains neither adapalene nor hydroquinone.
    violation: a test fails
    source: FR3.2
  - id: BR3.1
    statement: Each avoid list is exactly its row in entities.md, and every vague SPEC section 9 entry resolves to canonical IDs.
    category: constraint
    applies_to: AVOID
    trigger: module load
    logic: IF AVOID[concern] is read THEN it equals the avoid column of entities.md (FR4.1). The vague entries resolve as FR4.2 says: heavy oils, comedogenic ingredients and heavy creams to heavy_occlusives; alcohol-heavy formulas to the dryness row; strong acids and high-strength retinol to glycolic_acid, lactic_acid, retinol, retinal under redness.
    violation: a test fails for any concern
    source: FR4.1, FR4.2
  - id: BR3.2
    statement: Every ID in either table is a canonical ingredient ID.
    category: validation
    applies_to: LOOK_FOR, AVOID
    trigger: module load
    logic: IF a table value is read THEN isIngredientId(value) is true (u1's check).
    violation: a test loops both tables and fails on any other ID
    source: FR2.2, contract C1
  - id: BR4.1
    statement: lookFor returns the union of the concerns' look-for lists minus the union of the same concerns' avoid lists (avoid wins).
    category: calculation
    applies_to: lookFor
    trigger: call
    logic: IF concerns are given THEN result = (union of LOOK_FOR over the known concerns) minus (union of AVOID over the same concerns). Examples: ['acne'] gives azelaic_acid, benzoyl_peroxide, niacinamide, salicylic_acid; ['acne','redness'] drops benzoyl_peroxide; ['acne','dryness'] drops salicylic_acid and benzoyl_peroxide. An empty list gives an empty list. The result may be short or empty.
    violation: not applicable; never throws
    source: FR5.1, FR5.2, FR5.3
  - id: BR4.2
    statement: lookFor never returns an ID that avoid would return for the same concerns.
    category: constraint
    applies_to: lookFor, avoid
    trigger: call
    logic: IF lookFor(c) and avoid(c, flags) are both called THEN their results share no ID, because fragrance (added by the flags) is in no look-for list.
    violation: a test checks every concern and every pair of concerns
    source: FR5.2, assumption A3, contract C3
  - id: BR5.1
    statement: avoid returns the union of the concerns' avoid lists.
    category: calculation
    applies_to: avoid
    trigger: call
    logic: IF concerns are given THEN result = union of AVOID over the known concerns.
    violation: not applicable; never throws
    source: FR6.1, FR6.2
  - id: BR5.2
    statement: avoid adds fragrance when the flags contain redness or irritation.
    category: policy
    applies_to: avoid
    trigger: call
    logic: IF sensitivityFlags contains redness or irritation THEN add fragrance to the result. The flag none, or an empty list, adds nothing. Examples: ([], ['irritation']) gives ['fragrance']; (['dark_circles'], ['none']) gives [].
    violation: not applicable
    source: FR6.3
  - id: BR6.1
    statement: Results are new, sorted alphabetically by ID, and free of duplicates; duplicate inputs change nothing.
    category: calculation
    applies_to: lookFor, avoid
    trigger: call
    logic: IF either function returns THEN the array is a fresh copy (editing it never changes a table), sorted, de-duplicated; passing the same concern twice gives the same result as once.
    violation: a test fails
    source: NFR2, contract C3
  - id: BR6.2
    statement: Unknown concern or flag values are skipped, and no function throws or does I/O.
    category: validation
    applies_to: lookFor, avoid
    trigger: call
    logic: IF a concern name is not in CONCERN_TYPES, or a flag is not one of redness, irritation, none, THEN it is ignored (requirements assumption A2, review finding R-06); a plain table lookup is not used for unknown names. The functions perform no network, file or AI call and read no clock.
    violation: tests call both functions with unknown names (including constructor and __proto__) and expect no throw
    source: assumption A2, NFR1, NFR2, contract C3
```

| Rule | Plain summary |
|---|---|
| BR1.1, BR1.2 | Concern type comes from `lib/catalogue.ts`; tables cover all nine concerns |
| BR2.1, BR2.2, BR3.1, BR3.2 | The look-for and avoid tables are fixed, canonical and exact |
| BR4.1, BR4.2 | `lookFor`: union minus avoid; never overlaps `avoid` |
| BR5.1, BR5.2 | `avoid`: union plus fragrance for redness or irritation flags |
| BR6.1, BR6.2 | Sorted, de-duplicated, fresh arrays; unknown input skipped; never throws |
