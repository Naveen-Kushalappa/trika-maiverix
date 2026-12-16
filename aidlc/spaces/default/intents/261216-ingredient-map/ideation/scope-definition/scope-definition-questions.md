# Scope Definition Questions — Concern-to-ingredient map (B2)

Context: the approved intent statement leaves two items open that the product lead's review flagged: what "models ingredient strength in some way" means, and whether synonyms are in scope. It also asks for success checks that prove the avoid lists are concrete.

## Q1. [Product owner] What is the minimum scope that still delivers value to B3 and the catalogue?

A. The concern map for all nine SPEC §8 concern types, the `lookFor()` and `avoid()` functions (with the fragrance rule for redness or irritation), and tests
B. A, plus a lookup that turns display names (for example "Salicylic Acid (BHA)") into canonical IDs
C. B, plus strength handling
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q2. [Developer] What does "models ingredient strength" mean for this first version?

ingredients.json and SPEC §9 have avoid entries such as "high-strength retinol" and "High-strength Glycolic Acid". The product data has no concentration field; percentages appear only inside product names (for example "0.3% Retinol").

A. Strength-qualified IDs: separate IDs such as `retinol_high_strength` that can be avoided on their own, and the catalogue tags strong products with them
B. A "use with care" list beside the hard avoid list: strong actives go there, and the matching functions (B3) decide what to do with them
C. Defer strength to a later version: an ingredient is present or not (this narrows your earlier answer to Q11)
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q3. [Developer] Which names should the name-to-ID lookup understand?

A. A synonym table covering display names, INCI names and common alternative spellings
B. Only the display names that appear in the team's files (ingredients.json, updated prods.json)
C. No lookup in this version: the catalogue must use the canonical IDs directly
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q4. [Product owner] Is there a hard deadline?

The plan had B2 due Tue Dec 15 and the matching functions (B3) due Wed Dec 16; today is Wed Dec 16.

A. Yes: the minimum scope must be ready for B3 today; anything beyond it can follow later
B. Yes: everything in scope must be ready today
C. No hard deadline
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q5. [Product owner] Which success checks should be added?

The review noted that "tests pass" and "every concern has a mapping" do not prove the avoid lists are concrete.

A. Add all three: every vague SPEC §9 avoid entry ("heavy oils", "comedogenic ingredients", "alcohol-heavy formulas", "strong acids", "heavy creams") resolves to a non-empty list of canonical IDs; every ID used exists in ingredient_guide.json; `avoid()` adds fragrance when the flags include redness or irritation
B. Add only the first two
C. Keep the current success checks
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q6. [Product owner] What is ready today, and what follows?

Q1 puts the name lookup in today's minimum, and Q3 asks for a full synonym table (display names, INCI names, alternative spellings). Q4 says only the minimum must be ready today. A full INCI synonym table is much larger than the display names in the team's files.

A. Today: the map, `lookFor()`/`avoid()`, and the lookup for the display names in the team's files. Later: INCI names, other spellings, and the use-with-care list
B. Today: the map, `lookFor()`/`avoid()`, and the full synonym table. Later: the use-with-care list
C. Everything, including the use-with-care list, today
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Ready today (Must have): the concern map for all nine SPEC §8 concern types, `lookFor()` and `avoid()` with the fragrance rule for redness or irritation, a full synonym table (display names, INCI names, alternative spellings) mapped to canonical IDs, and tests (Q1, Q3, Q4, Q6)
- Follows later (Should have): a "use with care" list beside the hard avoid list for strong actives such as high-strength retinol; the matching functions (B3) decide what to do with it (Q2, Q6)
- Deadline: today's scope must be ready for B3 today, Wed Dec 16 (Q4)
- Success checks added: every vague SPEC §9 avoid entry resolves to a non-empty list of canonical IDs; every ID used exists in ingredient_guide.json; `avoid()` adds fragrance when the flags include redness or irritation (Q5)

- Looks correct
- Request changes

[Answer]: Looks correct
