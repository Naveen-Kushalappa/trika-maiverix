# Logical Components — u2-concern-map

There is no deployed component: the Unit is code in the Next.js app's `lib/ingredientMap.ts`, added after u1's vocabulary. It has no service boundary, failure domain or shared resource of its own.

| Logical component | Kind | Holds | Used by |
|---|---|---|---|
| `SensitivityFlag` | exported type | `'redness' \| 'irritation' \| 'none'` | `avoid` callers |
| `LOOK_FOR`, `AVOID` | exported constants | One frozen row of canonical IDs per concern (NFR2.3, NFR5.1) | `lookFor`, `avoid`, B3, the tests |
| Known-concern set, known-flag set | module-private `Set`s | `CONCERN_TYPES` and the three flags (NFR1.4) | the private argument-cleaning helper only |
| Argument-cleaning helper | module-private function | Non-array to `[]`, non-string and unknown values dropped (NFR1.3) | `lookFor`, `avoid` |
| ID comparator | module-private constant | Code-unit order, named once (NFR2.2) | `lookFor`, `avoid` |
| `lookFor`, `avoid` | exported functions | Union, minus avoid for `lookFor`; plus fragrance for the flags in `avoid` | B3 |

Dependency: `./catalogue.ts` (B1, merged) for `CONCERN_TYPES` and `ConcernType`, and u1's `IngredientId` and `isIngredientId` in the same file.

Blast radius: a wrong table entry changes every caller's filtering the same way, so a change goes through a normal PR with a test (contract ownership rules). Nothing else can fail: no I/O, no network, no state.
