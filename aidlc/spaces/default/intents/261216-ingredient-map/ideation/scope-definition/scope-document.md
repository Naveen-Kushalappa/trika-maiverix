# Scope Document — Concern-to-ingredient map (B2)

Builds on the approved intent statement (`ideation/intent-capture/intent-statement.md`). Feasibility & Constraints was skipped because this is a self-contained module with no integrations or regulatory exposure.

## In Scope — ready today (Wed Dec 16)

| Capability | Why it is in | Source |
|---|---|---|
| A look-for and avoid ingredient list for each of the nine concern types in SPEC §8 | The matching functions (B3) start from these lists | intent statement; Q1 |
| A way to get the combined look-for list for a user's concerns | Feeds SPEC §10 step 1 | intent statement; Q1 |
| A way to get the combined avoid list, which adds fragrance when the user is flagged for redness or irritation | Feeds SPEC §10 step 2 and protects sensitive users | intent statement; Q1 |
| A synonym table that turns display names, INCI names and common alternative spellings into the canonical ingredient IDs | Lets the catalogue and the team's files use familiar names without breaking matching | Q1, Q3, Q6 |
| Automated tests for all of the above | Required by the success checks | intent statement; Q1 |

## In Scope — follows later

| Capability | Why it waits | Source |
|---|---|---|
| A "use with care" list beside the hard avoid list, for strong actives such as high-strength retinol or high-strength glycolic acid; the matching functions (B3) decide what to do with it | The product data has no strength field, and only today's minimum is due today | Q2, Q4, Q6 |

## Out of Scope

| Item | Why | Source |
|---|---|---|
| Choosing or scoring products | That is B3's job; this module only supplies ingredient lists | intent statement |
| Verifying the lists against dermatology sources | The BA/HR/PM owners do this later; the module stays marked unreviewed until then | intent statement (Q6) |

## Deadline

- Today's scope must be ready for B3 today, Wed Dec 16. The plan had B2 due Tue Dec 15. (Q4)

## Success Checks

1. Every concern type in SPEC §8 has a look-for and an avoid mapping. (intent statement)
2. The automated tests pass. (intent statement)
3. The catalogue owner (B1) adopts the same canonical ingredient IDs. (intent statement)
4. Every vague SPEC §9 avoid entry ("heavy oils", "comedogenic ingredients", "alcohol-heavy formulas", "strong acids", "heavy creams") resolves to a non-empty list of canonical IDs. (Q5)
5. Every ID the module uses exists in ingredient_guide.json. (Q5)
6. The avoid list includes fragrance whenever the user is flagged for redness or irritation. (Q5)

## Value Stream

```
Team's files (ingredient_guide.json, ingredients.json)
  -> B2 concern map + synonym table (this work)
  -> B1/B5 catalogue entries use the same IDs
  -> B3 matching: look-for / avoid / candidates / score
  -> /api/recommend
  -> Priya sees products without ingredients her skin should avoid
```
<!-- Text fallback: the team's ingredient files feed this map and synonym table; the catalogue uses the same IDs; the matching functions use the lists to pick products; the recommendation API returns them; the user sees products free of ingredients she should avoid. -->

## Assumptions & Open Questions

None.
