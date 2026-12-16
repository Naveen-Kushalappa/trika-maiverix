# Intent Statement — Concern-to-ingredient map (B2)

## Problem Statement

- The recommendation rules need one testable source of the ingredients to look for and to avoid for each skin concern, so that a product containing an avoided ingredient is never shown to a user. [Q1] [desc]
- The product catalogue and the recommendation rules also need one shared ingredient vocabulary, so that matching never fails silently because the two sides spell an ingredient differently. [Q1] [desc]
- Today this knowledge exists only as a prose table in SPEC §9, with vague avoid entries such as "heavy oils", "comedogenic ingredients", "alcohol-heavy formulas" and "strong acids". [desc]

## Target Customer

| Who | How they benefit | Source |
|---|---|---|
| End user (Priya, the primary persona) | Is never recommended a product that could aggravate her skin | [Q2] |
| Teammates building the matching functions (B3) | Get look-for and avoid lists they can call directly | [Q2] [desc] |
| Teammates building the catalogue (B1/B5) | Get the ingredient vocabulary to enter products with | [Q2] [Q4] |

## Success Metrics

- Every concern type in SPEC §8 has a look-for and an avoid mapping. [Q3] [desc]
- The module's automated tests pass. [Q3] [desc]
- The catalogue owner (B1) adopts the same canonical ingredient IDs. [Q3] [desc]

## Initiative Trigger

- This is plan task B2, and the matching functions (B3) depend on it. [Q4]
- The catalogue (B1, in progress) needs the ingredient vocabulary before products are entered. [Q4]

## Sources for the Lists

- The canonical ingredient IDs come from the team's ingredient_guide.json. [Q9]
- The concrete avoid lists come from the team's ingredients.json, mapped to those IDs. [Q9]
- The lists are proposed now and stay marked unreviewed until the BA/HR/PM owners verify them. [Q6] [desc]

## Initial Scope Signal

- Workflow-selected scope: `mvp` (workflow-selected). [scope]
- User-confirmed product boundary: nothing is excluded from this first version. [Q8]
- This first version maps ingredient display names (for example "Salicylic Acid (BHA)") to canonical IDs, and models ingredient strength in some way. [Q11]

## Assumptions & Open Questions

None.
