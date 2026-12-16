# Functional Design Questions — u1-ingredient-vocabulary

Most of this Unit is settled by the requirements (FR1, FR7, FR8) and the contract (C1, C2). Two points are still open, and the contract review (finding R-06) flagged the first.

## Q1. [Developer] How should the name lookup treat punctuation?

Why it matters: the lookup (`toIngredientId`) must match "SALICYLIC-ACID" and the catalogue's `ceramide_np`. Deleting the punctuation would turn "ceramide_np" into "ceramidenp" and "L-Ascorbic Acid" into "lascorbic acid", so synonyms would have to be written in that squashed form.

- A. Turn every run of punctuation and underscores into one space, then lower-case and trim ("SALICYLIC-ACID" becomes "salicylic acid"; `ceramide_np` becomes "ceramide np")
- B. Delete punctuation and underscores outright
- X. Other (please specify)

[Answer]: A

## Q2. [Developer] Where does the synonym table come from, given the two source JSON files are not in the repository?

Why it matters: the requirements (FR7.3) want every name in ingredient_guide.json and ingredients.json covered, but only the examples quoted in the requirements and the names in `data/catalogue.json` are available here.

- A. Build the table now from the examples in the requirements, the catalogue's names and standard INCI and common names, and mark it unreviewed (the owners add anything missing later through a normal PR)
- B. Wait until the owners add the two files to the repository, then build the table from them
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
