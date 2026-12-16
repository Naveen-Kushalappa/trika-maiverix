# Integration Test Instructions — Concern-to-ingredient map (B2)

The two Units share one module and one test file, and they meet at one boundary: u2's tables are typed with u1's ingredient IDs, and u2 imports the concern list from B1's `lib/catalogue.ts`. The integration checks are therefore ordinary `node:test` cases in the same file; there is no service, database or network boundary.

## What is covered

- **u1 to u2:** every ID in `LOOK_FOR` and `AVOID` passes u1's `isIngredientId` (looped over all nine concerns).
- **B1 to B2:** the tables have exactly the keys of `CONCERN_TYPES` imported from `lib/catalogue.ts`, so a concern added there fails the build or a test.
- **Catalogue names to avoid filter:** the ingredient names in `data/catalogue.json` pass through `toIngredientId` and resolve as the contract expects (u1's catalogue test).
- **lookFor and avoid together:** for every single concern and every pair of concerns the two results share no ID.

## Run

```bash
node scripts/run-tests.mjs __tests__/ingredientMap.test.ts
```

or the whole suite with `npm test`.

## Not covered here

The matching functions that call these two functions (task B3) and the catalogue validator (task B1 follow-up) do not exist yet; their integration is tested when they are built.
