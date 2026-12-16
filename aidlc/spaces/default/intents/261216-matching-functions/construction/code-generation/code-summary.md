# Code Summary — Matching functions (B3)

## Files created

- `lib/recommend.ts` (174 lines): `candidates`, `score`, `pickByStep`, and the types `Severity`, `AnalysisInput` and `PickedProduct`. Imports only `./catalogue.ts` and `./ingredientMap.ts`; no I/O.
- `__tests__/recommend.test.ts` (335 lines): 15 `node:test` cases, including two T4 tests on the real 44-product catalogue.

No existing file was changed. `package.json`, `lib/catalogue.ts`, `lib/ingredientMap.ts` and all `app/` files are untouched.

## Key decisions

- Ingredient names always go through `toIngredientId` before they are compared with the avoid or look-for lists.
- When the avoid list holds `fragrance`, products with `fragrance_free: false` are also dropped (R-01). The scan found that no catalogue product spells out `fragrance` in `all_ingredients`, so names alone never trigger it.
- `pickByStep` takes candidates not filtered by tier and applies the tier itself, so it can relax the tier for an empty step (FR3.5) and flag `outside_budget`. Safety rules are never relaxed.
- Rank: score high to low, then price low to high, then product id in code-unit order. The second treatment is the second-ranked one and only when it targets a user concern the top one does not.
- Picked products are new objects with `outside_budget` added; inputs are never changed.

## Tests

- Test-first as the team's B3 rule says. Red run: `node scripts/run-tests.mjs __tests__/recommend.test.ts` gave 15 tests, 0 pass, 15 fail (the functions were undefined). To get per-test failures the developer put a placeholder `export {};` in `lib/recommend.ts` for that run only.
- Green run: 15 of 15 pass. `npm test`: 65 of 65 pass (50 existing plus 15 new). `npm run lint`: 0 errors, 9 warnings (unused variables in `__tests__/cameraCapture.test.ts`, not this work). `npm run build`: passes.
- No coverage figure: the team waived the 80% floor and the project has no coverage tool.

## Tests written but not executed

None.

## Deviations from the plan

- The Red-run placeholder file described above.
- A concern with an unknown severity is ignored along with unknown concern types, and an invalid `budgetTier` is treated as none.
- The second treatment comes from the same pool as the top one: when the requested tier has treatments, that pool is the in-tier ones.
