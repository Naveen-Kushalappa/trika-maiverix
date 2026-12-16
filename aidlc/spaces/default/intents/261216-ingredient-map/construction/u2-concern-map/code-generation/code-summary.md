# Code Summary — u2-concern-map

## Files modified

- `lib/ingredientMap.ts`: updated header comment and the `./catalogue.ts` import (`CONCERN_TYPES`, `ConcernType`), then `SensitivityFlag`, frozen `LOOK_FOR` and `AVOID` (nine concerns, rows exactly as in `entities.md`), private known-concern and known-flag `Set`s, one argument-cleaning helper, a named code-unit comparator, `lookFor` and `avoid`.
- `__tests__/ingredientMap.test.ts`: 10 new `node:test` cases appended after u1's 12.

No other file changed. `package.json`, `lib/catalogue.ts` and all `app/` files are untouched.

## Key decisions

- Non-array arguments are treated as an empty list; non-string elements and names outside the known sets are dropped, so `constructor`, `__proto__` and `toString` never reach a table lookup.
- Results are fresh arrays, de-duplicated and sorted in code-unit order; both tables and every row are frozen.
- The tests write the expected table rows out literally, so a wrong module entry fails a test.

## Tests

- Test-first as the team's B2 rule says. Red run: 22 tests, u1's 12 passed and the 10 new ones failed with `TypeError` (the exports did not exist). For that run only, the tests used a namespace import so a missing export failed a test instead of the whole file; they were switched to the plain named import once the code existed.
- Green run: `node scripts/run-tests.mjs __tests__/ingredientMap.test.ts` gives 22 of 22 passing (u1 and u2 share the file).
- `npm test`: 50 of 50 pass. `npm run lint`: 0 errors, 9 warnings (unused variables in `__tests__/cameraCapture.test.ts`, not this Unit). `npm run build`: passes.
- No coverage figure: the team waived the 80% floor and the project has no coverage tool.

## Tests written but not executed

None.

## Deviations from the plan

- The developer appended to the two files with a shell heredoc instead of the file-write tool. The content is as planned.
- No deviation in design, signatures or file scope.
