## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-12-16T06:26:58Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261216-ingredient-map/inception/domain-design/components.md > IngredientMap behaviour and responsibilities; Component Diagram | The exported surface that B1 and B3 will import is not pinned. The diagram uses `INGREDIENT_IDS`, `lookFor`, `avoid` and `isIngredientId`, but the name-to-ID function, the concern list and type, the sensitivity-flag type and the unreviewed marker have no names or signatures. Requirements FR7.1 and FR8.1 only say "a function" and "an exported value". Two downstream tasks will code against names the design leaves open. | Add a short export table giving each name, signature and return type. It should cover the ID list and type, the concern list and type, the flag type, `lookFor`, `avoid`, the name lookup and `isIngredientId`. It should also cover the unreviewed marker. State whether the results are `readonly` arrays. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261216-ingredient-map/inception/domain-design/components.md > IngredientMap behaviour (name lookup) | The order of name lookup steps is not specified. Stripping bracketed notes before the synonym check would reduce "Ethyl Ascorbic Acid (Vitamin C Derivative)" and "Petrolatum (full face)" to forms the synonym table may not hold. Checking the full normalised string first would not. | State the order: try the synonym table on the full normalised string, then on the bracket-stripped string, then fall back to snake_case. Also say how the unreviewed derivative name "Vitamin C Derivative" maps to `vitamin_c`. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261216-ingredient-map/inception/domain-design/components.md > entity Ingredient attributes | `displayName` is listed on Ingredient, but no requirement (FR1 to FR8) uses it and no function returns it. It may be dead data. | Remove `displayName` or name the requirement and function that use it. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261216-ingredient-map/inception/domain-design/components.md > avoid() behaviour; requirements FR6 | The behaviour for a mixed flag list such as `['none', 'redness']` is not stated. The flag `none` combined with another flag is possible under the SPEC §8 values. | State that `none` is ignored and that any other flag in the list triggers the fragrance rule. Add a test case for it. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261216-ingredient-map/inception/domain-design/decisions.md > ADR-003 | The concern type may drift from A1's `lib/contract.ts`. The design only records this as an open question and gives no guard. | Add a compile-time or test check that the module's concern list equals the nine frozen SPEC §8 values. Do this now, and again when A1 lands. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| sensor-traceability (domain-design) | PASS: no gaps, orphans, invalid entries or invalid targets | All 21 FR sub-IDs map to an owned entity or component. The single-component design has no circular dependency and no unresolved cross-reference. |

### Summary

The design is a sound single pure module with no dependencies and no cycles, and every FR traces to it. The one Major finding is that the exported API names and signatures are not pinned, which matters because B1 and B3 code against them. Fix that before construction, together with the minor lookup-order and flag-handling clarifications.
