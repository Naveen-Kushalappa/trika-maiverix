# External Dependency Map — Concern-to-ingredient map (B2)

Nothing outside this build gates it (questions file Q4, answer A). The items below are recorded for awareness. Each names the Bolt it touches (`bolt-plan.md`, Bolt 1).

| Item | Owner | Direction | Status | Gate? | If it slips |
|---|---|---|---|---|---|
| B1 `lib/catalogue.ts` and `data/catalogue.json` (concern type and catalogue names, contract C4) | Jayaprakash | Bolt 1 uses it | Already merged (PR #2) | No | Not applicable; it is in `main` |
| B3 matching functions | Mahantha | B3 waits on Bolt 1 | Starts after B2 merges | No (B3 is blocked by B2, not the other way round) | B3 slips by the same amount; no action inside B2 |
| BA/HR/PM review of the look-for and avoid lists | BA/HR/PM owners | Bolt 1 output is reviewed | Not done; the module ships with `INGREDIENT_MAP_REVIEWED` false | No (Q4, answer A: a note, not a gate) | The unreviewed marker stays; the lists ship as they are |
| B1 validator warning on names `toIngredientId()` cannot resolve | Jayaprakash | Follow-up after Bolt 1 | Open contract question | No | Unknown names stay uncaught by the avoid filter |

Everything else is inside the repository: no external APIs, data windows or approvals.
