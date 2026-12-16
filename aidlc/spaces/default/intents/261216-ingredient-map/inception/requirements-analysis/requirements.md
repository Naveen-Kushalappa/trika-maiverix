# Requirements — Concern-to-ingredient map (B2)

Sources: the approved intent statement (`ideation/intent-capture/intent-statement.md`), the scope document (`ideation/scope-definition/scope-document.md`), the code knowledge base (`codekb/trika-maiverix/business-overview.md`, `architecture.md`, `code-structure.md`), the team practices (`inception/practices-discovery/team-practices.md`), SPEC.md §8–§10, the team files ingredient_guide.json (v2.0, 2026-12-15) and ingredients.json, and the answers in `requirements-analysis-questions.md` (Q1–Q10).

## Intent Analysis

The recommendation rules (SPEC §10, steps 1–2; task B3) need to know, for a user's skin concerns, which ingredients to look for and which to avoid. Today that knowledge exists only as a prose table in SPEC §9 with vague entries. This work turns it into one pure, tested TypeScript module that:

- gives the catalogue (B1/B5) and the rules (B3) one shared vocabulary of ingredient IDs, so matching never fails silently on spelling (intent statement, Problem Statement);
- returns concrete look-for and avoid lists for any set of the nine SPEC §8 concerns, so a product with an avoided ingredient can be filtered out (US-6 AC4);
- turns the ingredient names people actually write ("Salicylic Acid (BHA)") into those IDs.

Type: new feature, single module. Complexity: standard. The lists are proposed from the team's files and stay marked unreviewed until the BA/HR/PM owners verify them (intent statement, Q6).

## Functional Requirements

### FR1 Canonical ingredient vocabulary

- **FR1.1** The module defines exactly the 34 ingredient IDs of ingredient_guide.json as its canonical IDs: `salicylic_acid`, `benzoyl_peroxide`, `adapalene`, `azelaic_acid`, `sulfur`, `niacinamide`, `vitamin_c`, `alpha_arbutin`, `tranexamic_acid`, `kojic_acid`, `licorice_extract`, `hydroquinone`, `glycolic_acid`, `lactic_acid`, `mandelic_acid`, `retinol`, `retinal`, `bakuchiol`, `peptides`, `hyaluronic_acid`, `glycerin`, `ceramides`, `urea`, `squalane`, `panthenol`, `centella`, `colloidal_oatmeal`, `allantoin`, `zinc_pca`, `clay`, `tea_tree_oil`, `caffeine`, `fragrance`, `heavy_occlusives`. (Q1)
- **FR1.2** The module exports the list of canonical IDs and a type for them, so the catalogue validator (B1) can check product data against the same list. (intent statement, success check 3)
- **FR1.3** The module exports `isIngredientId(value)`, which returns true only for a canonical ID. (Q10)

### FR2 Concern types

- **FR2.1** The module defines and exports a type and a list for the nine SPEC §8 concern values: `acne`, `dark_spots`, `pigmentation`, `enlarged_pores`, `dryness`, `oiliness`, `fine_lines`, `redness`, `dark_circles`. The contract task (A1) may later re-export or replace it. (Q5)
- **FR2.2** The look-for and avoid tables are keyed by that type so that a missing concern is a compile error (team practices, Code Style: exhaustive `Record<Union, T>` maps).

### FR3 Look-for lists per concern

Built from ingredients.json's recommended actives, mapped to canonical IDs (Q2), with adapalene and hydroquinone left out (Q3); actives with no guide ID (zinc oxide) are dropped (Q1).

| Concern | Look for |
|---|---|
| `acne` | `salicylic_acid`, `benzoyl_peroxide`, `niacinamide`, `azelaic_acid` |
| `dark_spots` | `vitamin_c`, `alpha_arbutin`, `tranexamic_acid`, `niacinamide` |
| `pigmentation` | `vitamin_c`, `alpha_arbutin`, `tranexamic_acid`, `niacinamide`, `azelaic_acid`, `kojic_acid` |
| `oiliness` | `niacinamide`, `salicylic_acid`, `zinc_pca` |
| `enlarged_pores` | `niacinamide`, `salicylic_acid`, `zinc_pca` |
| `dryness` | `hyaluronic_acid`, `ceramides`, `glycerin`, `squalane` |
| `fine_lines` | `retinol`, `peptides`, `vitamin_c` |
| `redness` | `centella`, `panthenol`, `azelaic_acid` |
| `dark_circles` | `caffeine`, `vitamin_c` |

- **FR3.1** Each concern's look-for list is exactly the row above. Source rows: acne ← `acne`; dark_spots and pigmentation ← `dark_spots`, plus for pigmentation the guide's ingredients rated "highly recommended" for pigmentation (`azelaic_acid`, `kojic_acid`); oiliness and enlarged_pores ← `oily_pores`; dryness ← `dryness`; fine_lines ← `fine_lines`; redness ← `redness_sensitive`; dark_circles ← SPEC §9 (caffeine, vitamin C), since ingredients.json has no row for it. (Q2)
- **FR3.2** No look-for list contains `adapalene` or `hydroquinone`. (Q3)

### FR4 Avoid lists per concern

Built from ingredients.json's avoid entries mapped to the nearest guide ID (Q1), plus the guide's "should not be recommended for" ratings (Q9). Entries with no guide ID (sodium lauryl sulfate, denatured/SD alcohol, physical scrubs and exfoliants) are dropped (Q9).

| Concern | Avoid | From |
|---|---|---|
| `acne` | `heavy_occlusives`, `fragrance` | coconut oil and isopropyl myristate → `heavy_occlusives`; heavy fragrance → `fragrance`; guide `acne_prone_skin` |
| `dark_spots` | `fragrance` | essential oils → `fragrance` |
| `pigmentation` | `fragrance` | as dark_spots |
| `oiliness` | `heavy_occlusives` | mineral oil, shea butter, petrolatum → `heavy_occlusives`; guide `oily_skin` |
| `enlarged_pores` | `heavy_occlusives` | as oiliness |
| `dryness` | `glycolic_acid`, `benzoyl_peroxide`, `clay`, `retinal`, `retinol`, `salicylic_acid`, `sulfur` | high-strength glycolic acid → `glycolic_acid`; guide `very_dry_skin` |
| `fine_lines` | (none) | harsh physical exfoliants have no guide ID |
| `redness` | `fragrance`, `glycolic_acid`, `benzoyl_peroxide`, `lactic_acid`, `retinol`, `retinal`, `vitamin_c`, `kojic_acid`, `tea_tree_oil`, `hydroquinone`, `adapalene` | fragrance/parfum and essential oils → `fragrance`; glycolic acid; benzoyl peroxide; guide `sensitive_skin` and `rosacea` |
| `dark_circles` | (none) | SPEC §9 lists none |

- **FR4.1** Each concern's avoid list is exactly the row above. (Q1, Q9)
- **FR4.2** Every vague SPEC §9 avoid entry resolves to a non-empty list of canonical IDs: "heavy oils" and "comedogenic ingredients" (acne) → `heavy_occlusives`; "heavy creams" (oiliness, enlarged pores) → `heavy_occlusives`; "alcohol-heavy formulas" (dryness) → the dryness row; "strong acids" and "high-strength retinol" (redness) → `glycolic_acid`, `lactic_acid`, `retinol`, `retinal`. (scope document, success check 4)

### FR5 `lookFor(concerns)`

- **FR5.1** Takes a list of concern names (for example `['acne', 'redness']`). (Q6)
- **FR5.2** Returns the union of the look-for lists of those concerns, minus every ID in the union of the same concerns' avoid lists. Avoid wins. (Q4)
  - Given `['acne']`, then the result is `azelaic_acid`, `benzoyl_peroxide`, `niacinamide`, `salicylic_acid`.
  - Given `['acne', 'redness']`, then `benzoyl_peroxide` is not in the result, because redness avoids it.
  - Given `['acne', 'dryness']`, then neither `salicylic_acid` nor `benzoyl_peroxide` is in the result.
- **FR5.3** Given an empty list, it returns an empty list.

### FR6 `avoid(concerns, sensitivityFlags)`

- **FR6.1** Takes a list of concern names and a list of SPEC §8 sensitivity flags (`redness`, `irritation`, `none`). (Q6; description)
- **FR6.2** Returns the union of the avoid lists of those concerns. (SPEC §10 step 2)
- **FR6.3** Adds `fragrance` when the flags contain `redness` or `irritation`. (description; scope document, success check 6)
  - Given `([], ['irritation'])`, then the result is `['fragrance']`.
  - Given `(['dark_circles'], ['none'])`, then the result is empty.

### FR7 Name-to-ID lookup

- **FR7.1** The module exports a function that turns an ingredient name into an ID. (scope document; Q3 of scope definition)
- **FR7.2** Matching ignores letter case, extra spaces, punctuation and bracketed notes, and checks an explicit synonym table. (Q8)
  - "Salicylic Acid (BHA)", "salicylic acid", "SALICYLIC-ACID" and "BHA" all give `salicylic_acid`.
- **FR7.3** The synonym table covers every guide display name, the INCI name where one exists, and the common alternative spellings, and at least every ingredient name that appears in ingredient_guide.json, ingredients.json and the key actives of updated prods.json that maps to a canonical ID. Examples: "Niacinamide (Vitamin B3)" → `niacinamide`; "Ethyl Ascorbic Acid (Vitamin C Derivative)" and "L-Ascorbic Acid" → `vitamin_c`; "Panthenol (Vitamin B5)" and "D-Panthenol" → `panthenol`; "Centella Asiatica (Cica)" → `centella`; "Retinaldehyde" → `retinal`; "Sodium Hyaluronate" → `hyaluronic_acid`. (Q3 and Q6 of scope definition)
- **FR7.4** The avoid-only names from ingredients.json map to their nearest guide ID: "Coconut Oil", "Isopropyl Myristate", "Mineral Oil", "Heavy Shea Butter", "Petrolatum (full face)" → `heavy_occlusives`; "Fragrance/Parfum", "Heavy Fragrance", "Essential Oils" → `fragrance`. (Q1)
- **FR7.5** A name that matches no synonym returns a best-guess snake_case string built from the name without its bracketed notes (for example "Zinc Oxide (Mineral SPF)" gives `zinc_oxide`). That string is not guaranteed to be a canonical ID; callers check it with `isIngredientId()`. (Q7, Q10)

### FR8 Unreviewed marker

- **FR8.1** The module states, in its header comment and in an exported value, that the lists are unreviewed and name their sources (ingredient_guide.json v2.0, ingredients.json, SPEC §9), until the BA/HR/PM owners verify them. (intent statement, Q6)

## Non-Functional Requirements

- **NFR1 Purity** The module makes no network calls, AI calls, file reads or writes, and has no side effects at import; it adds no new dependencies to package.json. (description; team practices, Code Style)
- **NFR2 Determinism** The same input always gives the same output. Every returned list has no duplicates and is sorted alphabetically by ID.
- **NFR3 Tests first** Tests in `__tests__/ingredientMap.test.ts` (node:test, no framework) are written before the module and cover every FR above with at least one happy path and two edge cases per function; they run in `npm test`. (team practices, Testing Posture; construction guardrails)
- **NFR4 Build health** `npm test && npm run lint && npm run build` pass, and the existing 18 tests stay green. (project Mandated rules)
- **NFR5 Type safety** The concern and ingredient types are string-literal unions, and the per-concern tables are exhaustive, so TypeScript's strict mode reports a missing concern. (team practices, Code Style)

## Constraints

- TypeScript strict mode, named exports only, no default export, no React or Next.js imports in `lib/` (code-structure.md; team practices).
- The SPEC §8 contract values are frozen; the module uses them exactly as written (project Forbidden rule).
- Today's scope must be ready for B3 today, Wed Dec 16 (scope document).
- Work happens on a `feat/B2-ingredient-map` branch and reaches `main` by pull request (team practices, Way of Working).

## Assumptions

- **A1** The lists are written into the module as constants, copied from the team's files, rather than read from JSON at runtime, because ingredient_guide.json and ingredients.json are not in the repository (they were shared outside it) and NFR1 forbids file reads.
- **A2** Concern names outside the nine §8 values are ignored at runtime rather than throwing, because the analysis contract (A1) validates input before it reaches B3, and TypeScript already rejects them at compile time.
- **A3** `fragrance` never appears in a look-for list, so `lookFor()` needs no sensitivity flags to apply "avoid wins".

## Out of Scope

- The "use with care" list for strong actives (scope document: follows later).
- Choosing, filtering or scoring products (B3).
- Changing ingredient_guide.json or ingredients.json; IDs outside the guide's 34 (Q1).
- Verifying the lists against dermatology sources (BA/HR/PM owners, later).

## Open Questions

- The BA/HR/PM owners still need to review the lists (FR8).
- A1's `lib/contract.ts` may later take over the concern type (FR2.1); the two must not drift.
- Removing look-for items under "avoid wins" can leave a combination with few look-for items (for example `['redness', 'dark_spots']` loses `vitamin_c`). B3 should handle short lists.
