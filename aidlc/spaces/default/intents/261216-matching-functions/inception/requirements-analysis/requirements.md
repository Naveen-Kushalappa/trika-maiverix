# Requirements — Matching functions (B3)

Sources: the request for B3 (PLAN.md task B3, owner Mahantha), SPEC.md §10 steps 3 to 5 and §13 test T4, the code knowledge base for this repo (`business-overview`, `architecture`, `code-structure` under `aidlc/spaces/default/codekb/trika-maiverix/`), the merged B2 module `lib/ingredientMap.ts` and `lib/catalogue.ts`, the team practices, B2's contract review findings (R-01, R-02), and the answers in `requirements-analysis-questions.md` (Q1 to Q4).

## Intent Analysis

After B2, the app can say which ingredients to look for and avoid. B3 turns that into a product choice: from the catalogue, find the products that suit a user's skin type and budget and contain nothing to avoid, score them against the user's concerns, and pick one product per routine step. These are pure functions with no AI, so a product with an avoided ingredient can never be shown, which is what test T4 checks. B4 (`/api/recommend`) later calls them and adds the LLM text.

Type: new feature, single module. Complexity: standard. Depth: Minimal.

## Functional Requirements

### FR1 Candidates

- **FR1.1** `candidates(analysis, catalogue, budgetTier?)` returns the catalogue products that pass every rule in FR1.2 to FR1.5, in catalogue order. An empty catalogue gives an empty list. (SPEC §10 step 3)
- **FR1.2** A product is kept only if its `skin_types` include the analysis `skin_type`. (SPEC §10 step 3)
- **FR1.3** A product is dropped if any name in its `all_ingredients`, turned into an ID with `toIngredientId`, is in the list `avoid(concerns, sensitivity_flags)` returns for that analysis. Names are never compared as raw strings. (SPEC §10 steps 2 and 3, contract rule for B3)
- **FR1.4** When `avoid(...)` contains `fragrance`, a product with `fragrance_free: false` is also dropped, whatever its ingredient names say. (contract review finding R-01; the scan found that no catalogue product spells out `fragrance` in `all_ingredients`, so names alone never trigger it)
- **FR1.5** When a budget tier is given, only products with that `tier` are kept; with no tier, all tiers are kept. (SPEC §10 step 3)

### FR2 Score

- **FR2.1** `score(product, analysis)` adds 3 times the severity weight (mild 1, moderate 2, severe 3) for each concern in the analysis that is in the product's `targets`. (SPEC §10 step 4)
- **FR2.2** It adds 1 for each of the product's `key_ingredients` that, turned into an ID with `toIngredientId`, is in `lookFor(concerns)`. A repeated name counts once. (SPEC §10 step 4)
- **FR2.3** A concern listed twice in the analysis counts once, at the higher severity. A concern outside the nine SPEC §8 values is ignored. The score is a whole number, 0 or more.

### FR3 Pick by step

- **FR3.1** `pickByStep(candidates, analysis, options?)` returns at most one product for each of `cleanser`, `moisturiser` and `sunscreen`, and one or two for `treatment`, in the step order of `PRODUCT_STEPS` (cleanser, treatment, moisturiser, sunscreen). (SPEC §10 step 5)
- **FR3.2** For each step the highest-scoring candidate of that step wins. On equal scores the cheaper product wins, then the smaller product `id`. (answer Q1)
- **FR3.3** A second treatment is added only when the analysis has at least two different concerns and the second-best treatment scores above zero for at least one concern that the top treatment does not target. Otherwise one treatment is returned. (answer Q2)
- **FR3.4** Sunscreen is always returned when the catalogue holds any sunscreen that passes the safety rules (FR1.2 to FR1.4). (SPEC §10 step 5)
- **FR3.5** When a step has no candidate in the requested budget tier, that step is picked again from the products of the other tiers that pass the safety rules (FR1.2 to FR1.4), and the step is left out only when nothing remains. Safety rules are never relaxed. (answer Q3)
- **FR3.6** Each returned product carries a flag `outside_budget` that is true when its tier differs from the requested tier (and false when no tier was requested). (answer Q4)

### FR4 Input and exports

- **FR4.1** The functions take a minimal analysis type defined in this module from SPEC §8: `skin_type`, `concerns` (each with a `type` and a `severity` of mild, moderate or severe) and `sensitivity_flags`. It is replaced by A1's `lib/contract.ts` types once those are merged. (A1 is not available yet)
- **FR4.2** The module exports `candidates`, `score` and `pickByStep` and the types they use, as named exports from a `lib/` module. `lookFor` and `avoid` stay in B2's module and are imported, not copied.

## Non-Functional Requirements

- **NFR1 Purity** The module makes no network or AI call, reads and writes no file, has no side effects at import, and adds no dependency. The catalogue is passed in as an argument, never loaded inside. (SPEC §10; team practices)
- **NFR2 Determinism and safety of inputs** The same input always gives the same output. No function changes its arguments or the catalogue. No function throws on an empty catalogue, an empty concern list, unknown values or a missing optional argument.
- **NFR3 Tests first** Tests in `__tests__/` (`node:test`, no framework) are written before the module and cover every FR above with at least one happy path and the edge cases; they run in `npm test`. They must cover T4: no returned product has an avoided ingredient, sunscreen is always present, and the budget tier is respected. (team practices, Testing Posture for B3; SPEC §13)
- **NFR4 Build health** `npm test && npm run lint && npm run build` pass and all existing tests stay green. (project rules)
- **NFR5 Type safety** Strict-mode TypeScript, named exports only, no default export, no React or Next.js imports in `lib/`.

## Constraints

- No change to the frozen SPEC §8 analysis contract; the local input type only mirrors it.
- Work is on `feat/B3-matching-functions`, cut from the unmerged `feat/B2-ingredient-map`; B3's pull request shows B2's commits until B2 merges.
- Express scope: Minimal depth and test strategy, no reviewer passes; plan approval stays on.

## Assumptions

- **A1** `catalogue` is the array `data/catalogue.json` holds (type `Catalogue` from `lib/catalogue.ts`); loading it is B4's job.
- **A2** The recommendation reads only `skin_type`, `concerns` and `sensitivity_flags` from the analysis; `referral_flag`, `confidence` and `summary` do not affect product choice.
- **A3** The B2 lists are unreviewed by the BA/HR/PM owners, so product choices are only as good as those lists.

## Out of Scope

- The LLM "why this suits you" text, the `/api/recommend` route and error format (B4); the explanation guard (B6).
- Loading or validating the catalogue (B1, B5) and adding synonyms for catalogue names that match no ingredient (`peptide_complex`, `shea_butter`; owners decide).
- The "use with care" list for strong actives and the stretch AM/PM routine (S1).

## Open Questions

- Catalogue names that match no ingredient concept are invisible to the avoid filter (B2 contract finding R-02); who reviews new catalogue names is for B5 and B3 follow-up.
- The premium tier has one product per step, so FR3.5 will often relax the tier for premium users.
