# Security Requirements — u1-ingredient-vocabulary

Unit: the ingredient vocabulary part of `lib/ingredientMap.ts` (library, embedded, no runtime of its own). Sources: `requirements.md` (NFR1 to NFR5), `functional-spec.md` and `rules.md` (BR4.1), `contract-summary.md` (C1, C2). No questions were needed: the requirements already state every target for this Unit, and no non-functional area is open.

The performance, scalability, reliability and observability documents are not produced for a library Unit.

## Requirements

| ID | Requirement | Inherits | Check |
|---|---|---|---|
| NFR1.1 | The module makes no network call, AI call, file read or write, and has no side effect at import. | NFR1 | Review of the imports; the module has no import beyond TypeScript types |
| NFR1.2 | The module adds no dependency to `package.json`. | NFR1 | `package.json` unchanged in the diff |
| NFR1.3 | No credential, key or secret appears in the module or its tests (the project's "keys only in server code" rule has nothing to apply to here). | NFR1 | Review of the diff |
| NFR1.4 | `toIngredientId` accepts any string, including empty, very long or unexpected characters, without throwing, running code or reading anything outside its input. The best-guess output contains only lower-case letters, digits and underscores. | NFR1 | Tests for empty, punctuation-only, long and non-ASCII input |
| NFR2.1 | The same input always gives the same output; no function reads the clock, random numbers or mutable shared state. | NFR2 | Tests call each function twice; the constants are not mutated by any function |
| NFR2.2 | The exported ID list and the synonym table are read-only (`readonly` types, frozen where cheap), so a caller cannot change the vocabulary for everyone. | NFR2 | Type check; a test that the list is the same after a call |
| NFR3.1 | Tests for this Unit are written first and fail before the code exists, then pass (team practice for B2). Each function has a happy-path test and at least two edge cases. | NFR3 | Test run output at Code Generation |
| NFR3.2 | The tests run in `npm test` with `node:test`, no framework. | NFR3 | `npm test` |
| NFR4.1 | `npm test && npm run lint && npm run build` pass after this Unit, and the existing 18 tests stay green. | NFR4 | The recorded Construction verification command |
| NFR5.1 | The ingredient ID type is a string-literal union derived from the exported list; the file compiles under TypeScript strict mode. | NFR5 | `npm run build` |

## Threat considerations

- The only input is an ingredient name written by a person or read from the catalogue. It is never executed or used to build a path, query or markup, so injection has no sink.
- The one risk that matters is a wrong match, not an attack: a name that fails to resolve to `fragrance` or `heavy_occlusives` is let through the avoid filter (contract review findings R-01, R-02, owned by B3 and B5, not this Unit).
- No user photo or personal data reaches this module.
