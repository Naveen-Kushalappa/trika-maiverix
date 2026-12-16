# Tech Stack Decisions — u1-ingredient-vocabulary

No new technology is chosen; everything comes from the project's existing stack and the team practices. Requirement IDs: NFR1.2 (no new dependency), NFR3.2 (test tooling), NFR5.1 (types).

| Area | Decision | Why |
|---|---|---|
| Language | TypeScript in strict mode | Project standard (team practices, Code Style) |
| Module | `lib/ingredientMap.ts`, pure, named exports only, no default export, no React or Next.js import | Team practice for `lib/`; same file as u2-concern-map (ADR-001) |
| Data | Typed constants in the module: the ID list, the synonym table, the review marker | ADR-002 and requirements assumption A1: the source JSON files are not in the repo and the module must not read files (NFR1.1) |
| Types | The ID type is `(typeof INGREDIENT_IDS)[number]`, a string-literal union | NFR5.1; snake_case codes exactly as the spec spells them |
| Tests | `node:test` and `node:assert/strict` in `__tests__/ingredientMap.test.ts`, run by the existing `npm test` script, written first | NFR3.1, NFR3.2; team Testing Posture for B2 |
| Dependencies | None added | NFR1.2 |
| Imports | `./catalogue.ts` is used by u2-concern-map only; this Unit imports nothing | Contract C4 |

Alternatives considered and rejected: a JSON data file read at run time (breaks NFR1.1 and needs the missing files); a regular-expression matcher in place of a synonym table (hides which names are covered and cannot be reviewed by the owners).
