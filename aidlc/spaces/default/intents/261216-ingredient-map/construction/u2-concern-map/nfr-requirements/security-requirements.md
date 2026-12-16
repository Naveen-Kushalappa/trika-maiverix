# Security Requirements — u2-concern-map

Unit: the concern look-for and avoid part of `lib/ingredientMap.ts` (library, embedded). Sources: `requirements.md` (NFR1 to NFR5), `functional-spec.md` and `rules.md` (BR6.2), `contract-summary.md` (C3, C4), and answer Q1 (a non-array argument is treated as an empty list). The performance, scalability, reliability and observability documents are not produced for a library Unit.

## Requirements

| ID | Requirement | Inherits | Check |
|---|---|---|---|
| NFR1.1 | The module makes no network call, AI call, file read or write, and has no side effect at import. Its only import is `./catalogue.ts` (contract C4). | NFR1 | Review of the imports |
| NFR1.2 | No new dependency is added to `package.json`. | NFR1 | `package.json` unchanged |
| NFR1.3 | `lookFor` and `avoid` never throw, whatever they are given: unknown concern or flag names (including `constructor` and `__proto__`), duplicates, `undefined`, `null`, a string or any other non-array argument. A non-array argument is treated as an empty list (answer Q1). | NFR1 | Tests for each case |
| NFR1.4 | Unknown names are skipped by comparing against `CONCERN_TYPES` and the three flag values, never by a plain object lookup that could reach inherited properties. | NFR1 | Tests with `constructor`, `__proto__`, `toString` |
| NFR2.1 | The same input always gives the same output. No clock, random value or mutable shared state. | NFR2 | Tests call each function twice |
| NFR2.2 | Every result is a new array, sorted alphabetically by ID with a fixed comparator (plain code-unit order) and without duplicates; editing a result never changes `LOOK_FOR` or `AVOID`. | NFR2 | Tests sort, de-duplicate and mutate a result |
| NFR2.3 | `LOOK_FOR`, `AVOID` and their lists are read-only (typed `Readonly`, frozen), so no caller can change the vocabulary for everyone. | NFR2 | Type check; a test that the tables are frozen |
| NFR3.1 | The u2 tests are written first and seen failing, then pass; each function has a happy path and at least two edge cases. | NFR3 | Test run at Code Generation |
| NFR3.2 | The tests live in `__tests__/ingredientMap.test.ts` and run in `npm test` with `node:test`. | NFR3 | `npm test` |
| NFR4.1 | `npm test && npm run lint && npm run build` pass after this Unit, and the earlier 40 tests stay green. | NFR4 | The recorded verification command |
| NFR5.1 | The tables are typed `Readonly<Record<ConcernType, readonly IngredientId[]>>`, so a missing concern or an unknown ingredient ID is a compile error under strict mode. | NFR5 | `npm run build` |

## Threat considerations

- The only inputs are concern and flag names, possibly parsed from model output by B3. They are only compared with fixed lists, never executed or used to build a path, query or markup.
- The risk that matters is a wrong list, not an attack: a missing avoid entry shows a product the user should not see (contract findings R-01, R-02, owned by B3 and B5). The unreviewed marker from u1 covers it for now.
- No user photo or personal data reaches this module.
