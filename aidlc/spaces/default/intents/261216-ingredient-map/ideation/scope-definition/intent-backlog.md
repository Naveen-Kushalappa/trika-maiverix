# Intent Backlog — Concern-to-ingredient map (B2)

Prioritised with MoSCoW. Derived from the approved intent statement (`ideation/intent-capture/intent-statement.md`) and the scope answers in `scope-definition-questions.md`.

| # | Item | MoSCoW | Due | Depends on | Source |
|---|---|---|---|---|---|
| IB-1 | Canonical ingredient IDs, taken from ingredient_guide.json | Must | Today | — | intent statement (Q9) |
| IB-2 | Look-for and avoid lists for all nine SPEC §8 concern types, with every vague SPEC §9 avoid entry turned into concrete IDs (using ingredients.json) | Must | Today | IB-1 | intent statement; Q5 |
| IB-3 | Combined look-for list for a user's concerns | Must | Today | IB-2 | Q1 |
| IB-4 | Combined avoid list, adding fragrance for redness or irritation | Must | Today | IB-2 | Q1, Q5 |
| IB-5 | Synonym table: display names, INCI names and alternative spellings mapped to canonical IDs | Must | Today | IB-1 | Q3, Q6 |
| IB-6 | Automated tests covering IB-2 to IB-5 and the six success checks | Must | Today | IB-2 to IB-5 | intent statement; Q5 |
| IB-7 | Share the canonical ID list with Jayaprakash in the team channel | Must | Today, once IB-1 is drafted | IB-1 | intent statement (Q7) |
| IB-8 | "Use with care" list for strong actives, beside the hard avoid list | Should | After today | IB-2 | Q2, Q6 |

## Sequencing

Dependency-first: IB-1, then IB-2 and IB-5 together, then IB-3 and IB-4, then IB-6. IB-7 goes out as soon as IB-1 is drafted so the catalogue work is not blocked. IB-8 follows once B3 has what it needs.

## Assumptions & Open Questions

None.
