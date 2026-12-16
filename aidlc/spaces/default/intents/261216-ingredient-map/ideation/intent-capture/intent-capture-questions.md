# Intent Capture Questions — Concern-to-ingredient map (B2)

## Sources

- [desc] Initial description: "Task B2 (US-6, SPEC §9): build lib/ingredientMap.ts, a pure TypeScript module mapping each concern type from SPEC §8 to \"lookFor\" and \"avoid\" ingredient lists, taken from the §9 concern→ingredient table and marked as unreviewed. Use canonical snake_case ingredient IDs that the catalogue (task B1) will also use, and turn vague avoid entries (\"heavy oils\", \"comedogenic ingredients\", \"alcohol-heavy formulas\", \"strong acids\") into concrete ingredient lists. Export lookFor(concerns) and avoid(concerns, sensitivityFlags), which adds fragrance when the flags include redness or irritation, so the B3 matching functions can use them. Add node:test tests in __tests__/ingredientMap.test.ts. No AI calls and no new dependencies."
- [scope] Workflow-selected scope: `mvp`.

## Q1. [Product owner] What problem does this map solve?

The spec's recommendation rules (SPEC §10, steps 1–2) start by working out which ingredients to look for and which to avoid for a user's concerns. Today that knowledge exists only as a prose table in SPEC §9.

A. The recommendation rules need a single, testable source of "look for" and "avoid" ingredients, so a product with an avoided ingredient is never shown (US-6 AC4)
B. The catalogue and the rules need one shared ingredient vocabulary, so matching never fails silently because two people spelled an ingredient differently
C. Both A and B
D. Not yet defined
X. Other (please specify)

[Answer]: C

## Q2. [Product owner] Who benefits from this work?

A. The end user (Priya, SPEC §4): she is never recommended a product that could aggravate her skin
B. The teammates building on it: the matching functions (B3) and the catalogue (B1/B5)
C. Both A and B
D. Not identified
X. Other (please specify)

[Answer]: C

## Q3. [Product owner] What does success look like for this piece of work?

A. Every concern type in SPEC §8 has a mapping, and the tests pass
B. A, plus the catalogue owner (B1) adopts the same ingredient IDs
C. B, plus no "avoid" entry is left as a vague category: each is a concrete list of ingredients
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q4. [Product owner] Why is this being done now?

A. It is task B2 in the hackathon plan (due Tue Dec 15), and the matching functions (B3, due Wed Dec 16) depend on it
B. The catalogue (B1, in progress) needs the ingredient vocabulary before products are entered
C. Both A and B
D. Not applicable
X. Other (please specify)

[Answer]: C

## Q5. [Product owner] Who are the key stakeholders?

A. Mahantha (builds it), Jayaprakash (catalogue B1/B5, must use the same IDs), Naveen (team lead, reviews and merges), and the BA/HR/PM owners who SPEC §9 says should verify the map
B. Only Mahantha and Naveen
C. A, plus the end user Priya as the person the map protects
D. Not identified
X. Other (please specify)

[Answer]: D

## Q6. [Product owner] Who decides what goes in the ingredient lists?

SPEC §9 says the table "is a starting point, not a reviewed reference" and that the non-technical owners should verify it.

A. Mahantha proposes the lists now; the BA/HR/PM owners verify them later, and the module stays marked unreviewed until they do
B. Naveen decides as team lead
C. The BA/HR/PM owners must decide before this is merged
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q7. [Product owner] How should progress and the final ID list be communicated?

A. Share the canonical ingredient ID list with Jayaprakash in the team channel as soon as it is drafted; the PR goes to Naveen for review
B. The PR is enough; no separate message
C. Update the Google Sheet task row only
D. None
X. Other (please specify)

[Answer]: A

## Q8. [Product owner] What should this first version not do?

A. Handle ingredient synonyms or alternative spellings (for example INCI names): the catalogue must use the canonical IDs exactly
B. Judge strength or concentration (for example "high-strength retinol"): an ingredient is either present or not
C. Both A and B are left out
D. None: nothing is excluded
X. Other (please specify)

[Answer]: D

## Q9. [Product owner] Which team files are the source for the ingredient lists?

The team shared five data files. ingredient_guide.json has 34 ingredients with snake_case IDs; ingredients.json has concrete per-concern avoid lists written as display names.

A. ingredient_guide.json is the source of the canonical ingredient IDs, and ingredients.json fills in the concrete avoid lists (mapped to those IDs)
B. Only SPEC §9's table; ignore the team files
C. Only ingredient_guide.json
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q10. [Product owner] Who are the stakeholders after all?

Q5 was answered "Not identified", but Q6 and Q7 name Mahantha (proposes the lists), the BA/HR/PM owners (verify them later), Jayaprakash (receives the ID list) and Naveen (reviews the PR). Which should the stakeholder map record?

A. Exactly those four named in Q6 and Q7
B. Those four, plus the end user Priya as the person the map protects
C. Keep "Not identified": record no stakeholders
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q11. [Developer] Q8 says nothing is left out of this first version. Does that mean it must handle both of these?

1. Display names and synonyms: for example ingredients.json writes "Salicylic Acid (BHA)" and "Fragrance/Parfum", while the IDs are `salicylic_acid` and `fragrance`.
2. Strength: for example "high-strength retinol" or "High-strength Glycolic Acid" as avoid entries, where the product data has no concentration field.

A. Yes, both: map display names to IDs and model strength somehow
B. Display names only: the module maps names to IDs, but strength is not modelled (an ingredient is present or not)
C. Neither: I meant nothing extra is out of scope beyond what SPEC already says
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Problem: the recommendation rules need one testable source of look-for and avoid ingredients, and the catalogue and rules need one shared ingredient vocabulary (Q1)
- Beneficiaries: the end user Priya and the teammates building B3 and B1/B5 (Q2)
- Success: every SPEC §8 concern type is mapped, the tests pass, and the catalogue owner (B1) adopts the same ingredient IDs (Q3)
- Why now: it is plan task B2 that B3 depends on, and the catalogue needs the vocabulary before products are entered (Q4)
- Stakeholders: Mahantha, Jayaprakash, Naveen and the BA/HR/PM owners (Q10, replacing Q5's "Not identified")
- Decisions on content: Mahantha proposes the lists from the team's files; BA/HR/PM verify later; the module stays marked unreviewed until then (Q6)
- Communication: share the ID list with Jayaprakash in the team channel once drafted; PR to Naveen (Q7)
- Sources: ingredient_guide.json gives the canonical IDs; ingredients.json gives the concrete avoid lists, mapped to those IDs (Q9)
- Boundary: nothing is excluded from this first version (Q8); it maps display names to IDs and models ingredient strength in some way (Q11)

- Looks correct
- Request changes

[Answer]: Looks correct
