# Tech Stack Decisions — u2-concern-map

No new technology is chosen; everything comes from the project's existing stack and the team practices. Requirement IDs: NFR1.2 (no new dependency), NFR3.2 (test tooling), NFR5.1 (types).

| Area | Decision | Why |
|---|---|---|
| Language | TypeScript in strict mode | Project standard |
| Module | Added to `lib/ingredientMap.ts` after u1's vocabulary; named exports only, no default export, no React or Next.js import | ADR-001, team practices for `lib/` |
| Imports | `import { CONCERN_TYPES, type ConcernType } from './catalogue.ts';` and u1's own exports | Contract C4, answer Q1 of Functional Design; `.ts` extension because tests and scripts run under plain `node` and `tsconfig` allows it |
| Data | Typed constants: `LOOK_FOR` and `AVOID`, `Readonly<Record<ConcernType, readonly IngredientId[]>>`, frozen | ADR-002, NFR5.1, NFR2.3 |
| Unknown input | Checked against `CONCERN_TYPES` and the flag list, never by plain object lookup | NFR1.4 |
| Sorting | Default code-unit order on the ID strings, fixed in a named comparator | NFR2.2; the order must not change when IDs are added |
| Tests | `node:test` and `node:assert/strict`, in the same `__tests__/ingredientMap.test.ts`, written first | NFR3.1, NFR3.2 |
| Dependencies | None added | NFR1.2 |

Alternatives considered and rejected: a type-only import with the module's own list of concern keys (a second source of truth for the nine values, contract C4 forbids it); reading the tables from JSON at run time (breaks NFR1.1).
