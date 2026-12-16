## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Verdict Dictated:** no
**Date:** 2026-12-16T06:49:22Z

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261216-ingredient-map/construction/u1-ingredient-vocabulary/functional-design/traceability.json > coverage FR7.3 | FR7.3 is marked `OK`, but the design admits (functional-spec Decisions, Q2 A) that ingredient_guide.json, ingredients.json and the updated prods.json key actives are not in the repository. Only the requirement examples and the 10 distinct names in data/catalogue.json can be tested. The requirement is only partly covered, and the prods.json key actives are not mentioned anywhere in the design. | Mark FR7.3 as partial with the reason (source files absent, later additive PR), and say in the spec that prods.json key actives are deferred along with the other two files. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261216-ingredient-map/construction/u1-ingredient-vocabulary/functional-design/entities.md > Ingredient attributes, SynonymEntry | components.md gives Ingredient the attributes id, displayName, synonyms. entities.md drops `displayName` without saying so. It also holds the same name data twice: `Ingredient.synonyms` and the `SynonymEntry` table. The two could disagree, and no rule says which one the module actually stores. | State that `SynonymEntry` rows are the single stored form and `Ingredient.synonyms` is derived from them (or remove it). Say that `displayName` is intentionally left out because the C1 contract exports nothing for it. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261216-ingredient-map/construction/u1-ingredient-vocabulary/functional-design/rules.md > BR2.1, BR2.2, BR2.4 | The design does not say what "punctuation" means. A non-ASCII letter such as "é" or a dash such as "–" could be kept or turned into a space. Unbalanced or nested brackets ("Salicylic Acid (BHA") are not covered. The second pass needs the raw input, but step 2 of W2 has already replaced the brackets, and the spec does not say the raw string is kept. | Define the character class (for example, anything outside a-z and 0-9 after lower-casing becomes a space). Say that bracket removal works on the original string, and give the rule for unbalanced brackets. Add one test case for each. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261216-ingredient-map/construction/u1-ingredient-vocabulary/functional-design/rules.md > BR2.2 vs functional-spec.md > W2 step 3 | W2 checks for an empty result before the table lookup (step 3). BR2.2 omits this check and BR2.4 mentions it only as a fallback. A name that is only a bracketed note, such as "(BHA)", takes a different path in each place: the whole-name lookup on "bha", then an empty second pass. | Add the empty-input rule to BR2.2 so the rule and the workflow agree. Add an explicit expectation for a note-only name. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| Cross-check of data/catalogue.json ingredient names against BR2.5 | The 10 distinct names (aqua, ceramide_np, dimethicone, glycerin, hyaluronic_acid, niacinamide, salicylic_acid, titanium_dioxide, zinc_oxide, zinc_pca) are all handled. Six resolve to canonical IDs. Four stay non-canonical, as C1 and the B3 rule require. | Consistent with contract C1 and the B3 catalogue-names rule. |
| Cross-check of the 34 IDs in entities.md against FR1.1 | All 34 match. | No drift. |
| Cross-check of the unit boundary against unit-of-work.md and the story map | FR1.1-FR1.3, FR7.1-FR7.5 and FR8.1 are all in U1. U1 does not touch concerns. | Unit boundary respected. |

### Summary

The design is implementable. The 34 IDs, the normalisation and lookup order, the best-guess fallback and the unreviewed marker all match FR1, FR7, FR8 and contract C1/C2, and the catalogue names resolve as the contract requires. The remaining items are four Minor gaps: an overstated FR7.3 coverage claim, a duplicated synonym representation, an undefined "punctuation" class with bracket edge cases, and a small rule/workflow mismatch for empty input.
