# Risk and Sequencing Rationale — Concern-to-ingredient map (B2)

## Heuristic used

Foundation first (questions file Q2, answer A): build the shared base before the part that depends on it. No scoring model (WSJF, which ranks work by value and urgency against size) is used. With one Bolt and two Units there is nothing to rank.

## Why this order

- `u2-concern-map` uses `u1-ingredient-vocabulary`'s ingredient ID type and `isIngredientId()`. U2's tables are typed with it and U2's tests check every table value with it (`unit-of-work-dependency.md`).
- Both Units edit `lib/ingredientMap.ts` and `__tests__/ingredientMap.test.ts`, so they cannot be built at the same time without guaranteed merge conflicts.
- The one valid order, U1 then U2, is also the plan. The plan does not deviate from the topological order of the dependency graph.

## Grouping and parallelism decisions

- Both Units are in one Bolt (Q1, answer A). The reason is size: B2 is one module and one test file, and a second Bolt would only add a review stop.
- The person first answered "parallel worktrees" for Q3, which conflicted with one Bolt, foundation-first order and the shared files. After the follow-up they chose serial: U1, then U2.

## Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| A catalogue ingredient name does not resolve to the right canonical ID (INCI names such as `parfum`) | Medium | Medium | The synonym table includes the catalogue's names; U1 tests resolve every name in `data/catalogue.json` (contract rule for B3) |
| The look-for and avoid lists are unreviewed by the BA/HR/PM owners | High | Medium | The exported unreviewed marker names the sources (FR8.1); recorded as a note in `external-dependency-map.md`, not a gate (Q4, answer A) |
| B3 depends on behaviours the contract leaves open (accepted review findings R-01 to R-06, for example how punctuation is handled) | Medium | Medium | Accepted as risk at the Contract Design gate; the person named no worry about it (Q5, answer D). Settle each in a test as the Unit is built |
| An unknown ingredient name is not caught by the avoid filter | Low | Low | Open contract question for a B1 follow-up; does not block B2 |

## Overall assessment

Low risk. The work is a pure module with no I/O, no dependencies and a frozen contract. The person named no particular worry (Q5, answer D), so the confidence hypothesis in `bolt-plan.md` covers the whole Bolt rather than one risky part.
