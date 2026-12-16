## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-16T06:38:07Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261216-ingredient-map/inception/contract-design/contract-summary.md > Rule for B3: catalogue names | The catalogue already records `fragrance_free` for every product (`lib/catalogue.ts`), but the rule for B3 only compares ingredient names. A product marked `fragrance_free: false` whose ingredient list does not spell out fragrance in a recognised way (for example only a fragrance compound such as linalool) would pass the avoid filter and could be shown to a user with redness or irritation (SPEC §6 US-6 AC4, §10 step 2). | Add a rule for B3: when `avoid()` returns `fragrance`, exclude any product with `fragrance_free: false`, whatever its ingredient names say. | New |
| R-02 | Major | aidlc/spaces/default/intents/261216-ingredient-map/inception/contract-design/contract-summary.md > Rule for B3: catalogue names, and Open questions (C2) | An ingredient name the synonym table does not know matches nothing, so the avoid filter lets it through. The promised coverage is "the catalogue's names", but today's catalogue is four example products, and task B5 will add 30 to 50 real ones with names written after this module (for example plant oil or butter names that should count as `heavy_occlusives`). The only safeguard suggested is a B1 validator warning, left as a question with no owner and marked as blocking neither unit. | Decide at the gate who checks new catalogue names against the avoid concepts and when. For example, give B5 a step that lists every name `toIngredientId()` cannot resolve to a canonical ID, have someone review that list and add synonyms, and record the owner in the contract. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261216-ingredient-map/inception/contract-design/contract-summary.md > C4, closing note | The note says it replaces ADR-003 and part of FR2.1, but the documents still say the opposite: FR2.1 and `unit-of-work.md` (U2 responsibilities) tell U2 to define and export the concern list, `decisions.md` shows ADR-003 as Accepted, and `components.md` lists a concern type among the module's responsibilities. Whoever writes the code from those could create a second concern list. | Update FR2.1, the U2 responsibilities, ADR-003 and the component entry, or have the contract name each of these as superseded. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261216-ingredient-map/inception/contract-design/contract-summary.md > C4 spec block | The import path is not pinned. Tests and scripts run under plain `node`, so a value import written as `./catalogue` or `@/lib/catalogue` would fail there. The new module needs only the type, so a value import is also unnecessary unless it reads `CONCERN_TYPES` at run time. | State the exact line, for example `import type { ConcernType } from './catalogue.ts'`, or a value import with the same path if the list is used at run time. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261216-ingredient-map/inception/contract-design/contract-summary.md > C2 row, and Rule for B3: catalogue names | Two statements do not match the merged code. `scripts/validateCatalogue.ts` does not import anything from `lib/ingredientMap.ts`, so the B1 validator is only a possible future consumer. The catalogue holds no `parfum`, although it is given as an example of the catalogue's names. It also cannot simply reject names that fail `isIngredientId()`, because valid entries such as `aqua` and `ceramide_np` would fail. | Mark the B1 validator as a future consumer, say it must resolve names with `toIngredientId()` and only warn on unresolved ones, and describe `parfum` as an expected future spelling. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261216-ingredient-map/inception/contract-design/contract-summary.md > C1 to C3 spec blocks | Three behaviours B3 relies on are left open: whether punctuation is deleted or treated as a space (this decides whether `SALICYLIC-ACID` and `ceramide_np` match), that every canonical ID resolves to itself, and that unknown concern or flag values are ignored (requirements assumption A2). "No function throws" alone does not say the last one, and a plain table lookup on an unknown concern would throw. | State all three in the contract and cover them with tests: punctuation and underscores become a space, `toIngredientId(id) === id` for all 34 IDs, and unknown values are skipped. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| none listed | not run | The stage names no validation tool; references were checked by reading `lib/catalogue.ts`, `data/catalogue.json`, `scripts/validateCatalogue.ts` and SPEC.md. |

### Summary

The export surface is clear enough to build U1 and U2, and the concern type matches the merged catalogue module. The point to weigh before approving is that the rule handed to B3 lets an unrecognised or unlisted fragrance or heavy ingredient through the avoid filter.
