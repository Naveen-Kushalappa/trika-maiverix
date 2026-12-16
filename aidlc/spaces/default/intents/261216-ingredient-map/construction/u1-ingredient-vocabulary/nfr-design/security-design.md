# Security Design — u1-ingredient-vocabulary

Unit: the ingredient vocabulary part of `lib/ingredientMap.ts`. It is a pure library, so no authentication, encryption, headers or audit logging apply. Sources: `security-requirements.md`, `tech-stack-decisions.md`, `functional-spec.md`, `contract-summary.md`, and answer Q1 (a `Map` for the synonym table). The performance, scalability, reliability and observability designs are not produced for a library Unit.

## Design decisions

| Requirement | Design | How it is checked |
|---|---|---|
| NFR1.1 No I/O or import side effect | The module imports nothing. All data is constants built at load from literal arrays; nothing runs beyond building them. | Review of the import list; tests import the module with no setup |
| NFR1.2 No new dependency | Only TypeScript and `node:test` already in the project | `package.json` unchanged |
| NFR1.3 No secrets | The module holds ingredient names only | Review of the diff |
| NFR1.4 Safe on any input | `toIngredientId` takes a `string`, normalises it with string operations only and reads the synonym `Map` with `.get()`. A `Map` holds only entries that were added, so `constructor`, `__proto__`, `toString` and similar names return no entry and fall to the best guess. The best guess keeps only `a-z`, `0-9` and `_`: any other character (including non-ASCII letters) becomes a separator, and runs of separators collapse. Bracketed notes are removed with a single linear pass that handles unbalanced brackets by leaving the rest as text. | Tests: empty, whitespace-only, punctuation-only, `constructor`, `__proto__`, non-ASCII, unbalanced brackets, a 10,000-character string |
| NFR2.1 Deterministic | No clock, random value or shared mutable state; the `Map` is built once and never written after load | Tests call each function twice and compare |
| NFR2.2 Read-only vocabulary | `INGREDIENT_IDS` is typed `readonly` and frozen with `Object.freeze`; the `Map` is not exported, only used inside `toIngredientId` | Type check; a test that a frozen list rejects a push in strict mode |
| NFR3.1, NFR3.2 Tests | Test file written before the code, run by `npm test` | Test run at Code Generation |
| NFR4.1 Build health | The verification command runs after the Unit | The recorded command |
| NFR5.1 Types | `IngredientId = (typeof INGREDIENT_IDS)[number]`, strict mode | `npm run build` |

## Notes

- Normalisation (functional design BR2.1) treats every character outside `a-z` and `0-9` after lower-casing as a separator. This settles how non-ASCII letters behave and removes the "punctuation" ambiguity.
- Very long input costs time in proportion to its length only, because every step is a single pass; no pattern with nested repetition is used.
