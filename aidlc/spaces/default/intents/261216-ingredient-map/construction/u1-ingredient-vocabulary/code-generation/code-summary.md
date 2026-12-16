# Code Summary — u1-ingredient-vocabulary

## Files created

- `lib/ingredientMap.ts` (236 lines): the 34 frozen canonical IDs and `IngredientId` type, `isIngredientId`, `INGREDIENT_SYNONYMS` and the private `Map` built from it, `toIngredientId`, `INGREDIENT_MAP_REVIEWED` and `INGREDIENT_MAP_SOURCES`. No imports, no I/O.
- `__tests__/ingredientMap.test.ts` (210 lines): 12 `node:test` cases.

No existing file was changed. `package.json` is unchanged.

## Key decisions

- Synonym table: a private `Map` built from the exported `INGREDIENT_SYNONYMS` list, so odd names such as `constructor` cannot hit inherited properties and the duplicate-name test can read the list.
- Normalising: lower-case, anything outside `a-z` and `0-9` becomes a space, collapse and trim.
- Bracketed notes are removed in one pass; a bracket closes only when its type matches the last opener, so `[a (b] c)` keeps the stray `]` as text (not specified in the plan; the developer's choice).
- The table also holds standard INCI and common names the developer added (for example `kaolin`, `nicotinamide`, `squalene`). They are unreviewed, as the module header says.

## Tests

- Test-first as the team's B2 rule says. Red run: `node scripts/run-tests.mjs __tests__/ingredientMap.test.ts` failed with `ERR_MODULE_NOT_FOUND` for `lib/ingredientMap.ts` before the module existed. Green run: 12 of 12 pass.
- `npm test`: 40 of 40 pass (28 existing plus 12 new). The plan and requirements say "18 existing tests"; the suite already had 28, all green.
- `npm run build`: passes.
- `npm run lint`: fails with 154 problems (75 errors, 79 warnings), none in this Unit's files (`npx eslint lib/ingredientMap.ts __tests__/ingredientMap.test.ts` exits 0). The errors are in the project's `.claude/` files and in app pages such as `app/report/page.tsx`. They were there before this Unit and nothing here changed lint settings.
- No coverage figure: the team waived the 80% floor and the project has no coverage tool.

## Tests written but not executed

None.

## Deviations from the plan

- The extra bracket-type matching rule above.
- The extra standard names in the synonym table.
- The existing test count (28, not 18).
