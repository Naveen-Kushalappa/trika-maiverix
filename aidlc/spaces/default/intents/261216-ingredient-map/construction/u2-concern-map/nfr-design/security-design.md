# Security Design — u2-concern-map

Unit: the concern look-for and avoid part of `lib/ingredientMap.ts`. It is a pure library, so authentication, encryption, headers and audit logging do not apply. Sources: `security-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md`, and answer Q1 (code-unit sort order). Performance, scalability, reliability and observability designs are not produced for a library Unit.

## Design decisions

| Requirement | Design | How it is checked |
|---|---|---|
| NFR1.1 No I/O, one import | The only import is `./catalogue.ts` for `CONCERN_TYPES` and `ConcernType` (contract C4); nothing runs at import beyond building constants. | Review of the import list |
| NFR1.2 No new dependency | Only TypeScript and `node:test` already in the project | `package.json` unchanged |
| NFR1.3 Never throws | Each function first turns its arguments into a clean list: a non-array becomes `[]` (answer Q1 of NFR Requirements); array elements that are not strings are dropped; strings not in the known set are dropped. Only clean, known values reach the table lookups. | Tests: `undefined`, `null`, a string, a number, an array with `null`, a number and an unknown name |
| NFR1.4 No inherited-property hits | Known concerns are checked against a private `Set` built from `CONCERN_TYPES`, and known flags against a private `Set` of the three flag values. Tables are read only after that check, so `constructor`, `__proto__` and `toString` are dropped, never looked up. | Tests with those names |
| NFR2.1 Deterministic | No clock, random value or mutable state; the two `Set`s and the tables are built once | Tests call each function twice |
| NFR2.2 Fresh, sorted, unique results | Collect IDs in a `Set` (removes duplicates), copy to a new array, sort with one named comparator, plain code-unit order (answer Q1). A caller editing the result touches only its own copy. | Tests: sorted, no duplicates, edit a result then call again |
| NFR2.3 Read-only vocabulary | `LOOK_FOR` and `AVOID` are typed `Readonly<Record<ConcernType, readonly IngredientId[]>>`; each row array and each table is frozen with `Object.freeze` | Type check; tests that pushing to a row, or replacing a row, throws in strict mode |
| NFR3.1, NFR3.2 Tests | Written before the code in `__tests__/ingredientMap.test.ts`, run by `npm test` | Test run at Code Generation |
| NFR4.1 Build health | The verification command runs after the Unit | The recorded command; all existing tests stay green |
| NFR5.1 Types | `Record<ConcernType, ...>` makes a missing concern a compile error; `IngredientId` makes an unknown ID one | `npm run build` |

## Notes

- `lookFor` and `avoid` share one private helper that turns the concern argument into a clean list of known concerns, so the two cannot drift on how unknown input is skipped.
- A value that fails the check is skipped without a message: the functions report nothing and log nothing (no data leaves the module).
- Linear cost: every step is one pass over a list of at most nine concerns and the table rows, so long or odd input cannot cause a slow path.
