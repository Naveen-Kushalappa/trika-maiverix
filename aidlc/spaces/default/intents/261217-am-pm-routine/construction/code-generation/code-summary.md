# Code Summary — AM/PM routine (US-7)

## Files

- Created `lib/routine.ts`: `buildRoutine(products)` returns `{ am, pm, notes }` from the recommended products only. Rules: cleanser and moisturiser in both lists, sunscreen morning only; retinoid, glycolic/lactic/mandelic acid, benzoyl peroxide or hydroquinone treatments at night only; vitamin C treatments in the morning only; any other treatment in both. Notes for a retinoid (sunscreen every morning), a retinoid with an exfoliating acid (different nights), no sunscreen, and an always-present last safety note. Pure TypeScript, ingredient names matched through `toIngredientId`.
- Created `__tests__/routine.test.ts`: 7 cases.
- Modified `app/recommendations/page.tsx`: a `RoutineSection` (morning card, night card, notes) shown below the product steps once products have loaded and there is at least one. It reads the same products as the list above it, so the budget choice changes it.
- Modified `SPEC.md`: one §15 row. §8 and §11 untouched.

## Decisions

- Rules, not AI: morning versus night is a safety call, so code decides and tests cover it; no key, no cost, no network call.
- The routine adds no field to the recommend response or the catalogue.
- The owner overrode the project rule "never start stretch work (US-7) before US-1 to US-6 pass" by asking for it in chat.

## Red run (before `lib/routine.ts` existed)

```
# Error [ERR_MODULE_NOT_FOUND]: Cannot find module '.../lib/routine.ts' imported from .../__tests__/routine.test.ts
not ok 1 - __tests__/routine.test.ts
# tests 1
# pass 0
# fail 1
```

After the module was written, the same command gave 7 pass and 0 fail.

## Results

`npm test` 331 of 331 pass, `npm run lint` 0 errors (12 warnings that already existed), `npm run build` and `npx tsc --noEmit` clean. Checked by hand in a browser with a saved oily/acne analysis: the morning and night cards show, sunscreen is only in the morning, and the cards follow the budget choice.

## Tests written but not run in this stage

None. The page has no automated tests (team rule); it was checked by hand.

## Deviations from the plan

- The explicit sort inside `buildRoutine` was dropped because the build loop already walks the steps in routine order; the result is the same.
