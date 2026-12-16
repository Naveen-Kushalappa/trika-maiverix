# Delivery Planning Questions — Concern-to-ingredient map (B2)

Context: two Units of Work, `u1-ingredient-vocabulary` and `u2-concern-map`, both written into the same file `lib/ingredientMap.ts` and the same test file. `u2-concern-map` depends on `u1-ingredient-vocabulary`, so the only valid order is U1 then U2 (unit-of-work-dependency.md). A Bolt is one build pass over a piece of the work, ending in something that runs.

## Q1. [Delivery] How should the two Units be grouped into Bolts?

Why it matters: it decides how many separate build passes (and review stops) B2 has.

- A. One Bolt holding both Units, built U1 then U2 in one pass
- B. Two Bolts, one per Unit: Bolt 1 = U1 (the vocabulary), Bolt 2 = U2 (the concern map)
- C. Thin slices across both Units
- X. Other (please specify)

[Answer]: A

## Q2. [Delivery] Which ordering rule should the plan record?

Why it matters: the rationale file must name a heuristic. The dependency graph already forces U1 before U2, so this only chooses how we describe it.

- A. Foundation first: U1 provides the ingredient type and `isIngredientId()` that U2 needs, so it goes first (no scoring model)
- B. Score with WSJF (value and urgency against size) and rank the Bolts
- C. Risk first: build whichever Unit has the most unknowns first, even if that breaks the dependency order
- X. Other (please specify)

[Answer]: A

## Q3. [Delivery] Can any Bolts be built at the same time?

Why it matters: both Units edit `lib/ingredientMap.ts` and `__tests__/ingredientMap.test.ts`.

- A. No, strictly one after another (U1, then U2)
- B. Yes, in parallel worktrees, with the merge conflicts sorted out afterwards
- X. Other (please specify)

[Answer]: A (first answered B; it conflicted with one Bolt, foundation-first order and the shared files, so the person chose serial U1 then U2 after the follow-up)

## Q4. [Delivery] Is anything outside this build going to hold it up?

Why it matters: the dependency map records outside gates. What we found: B1's `lib/catalogue.ts` and `data/catalogue.json` are already merged (PR #2), so nothing in B2 waits on another team. B3 (matching functions) will wait for B2, and the BA/HR/PM owners have not yet reviewed the ingredient lists.

- A. Nothing blocks B2. Record B3 waiting on B2, and the unreviewed lists as a note, not a gate
- B. The owners' review of the lists must finish before U2 is done (a real gate)
- X. Other (please specify)

[Answer]: A

## Q5. [Developer] What worries you most about this build, so we tackle it early?

Why it matters: the Bolt's confidence hypothesis should test the biggest worry.

- A. Catalogue ingredient names (INCI style, for example `parfum`, `aqua`) not mapping to the right canonical IDs
- B. The look-for and avoid lists being wrong or incomplete, since the owners have not reviewed them yet
- C. Behaviours B3 relies on that the contract leaves open (the six accepted review findings, such as how punctuation is handled)
- D. Nothing in particular; it is small and well specified
- X. Other (please specify)

[Answer]: D

## Q6. [Delivery] Who builds the Bolts?

Why it matters: team-allocation.md names an owner for each Bolt. The mvp plan skips team formation, so the default is the AI developer agent working with Mahantha, who owns contracts C1 to C3 and reviews.

- A. The AI developer agent builds every Bolt, with Mahantha reviewing; Naveen reviews the PR and merges
- X. Other (please specify)

[Answer]: A (the only option offered; the mvp plan skips team formation, so this is the default, not a choice the person made)

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
