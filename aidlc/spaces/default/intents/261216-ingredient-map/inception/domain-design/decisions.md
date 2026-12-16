# Architecture Decisions — Concern-to-ingredient map (B2)

Inputs: `inception/requirements-analysis/requirements.md`, `codekb/trika-maiverix/architecture.md`, `codekb/trika-maiverix/component-inventory.md`, `inception/practices-discovery/team-practices.md`.

## ADR-001: One module for the vocabulary and the concern map

- **Status:** Accepted
- **Context** — The requirements give the new code two jobs: the ingredient vocabulary (FR1, FR7) and the concern look-for/avoid map (FR2–FR6). The catalogue validator (B1) will need only the vocabulary; the matching functions (B3) need both. The task description names a single file, `lib/ingredientMap.ts`, and today is the deadline for B3 (scope document).
- **Decision** — Put both jobs in one pure module, `lib/ingredientMap.ts`, with one test file, `__tests__/ingredientMap.test.ts`.
- **Consequences** — Positive: one file to review and test, matching the task description and the "one test file per lib module" practice; B1 and B3 import from one place. Negative: B1 will import a module that also contains the concern map, and the file holds two kinds of change (spellings, dermatology lists). Neutral: the vocabulary has no dependency on the concern map, so it can move to its own module later without changing callers that import only it.
- **Alternatives Rejected** — Two modules (`lib/ingredients.ts` for the vocabulary, `lib/ingredientMap.ts` for the concern map): cleaner separation of change reasons, but adds a file and a test file with no current caller that needs the split.
- **Security and compliance** — None: no personal data, no I/O, no secrets.

## ADR-002: Data is written into the module as constants

- **Status:** Accepted
- **Context** — The lists come from ingredient_guide.json and ingredients.json, which the team shared outside the repository. The module must make no file reads (NFR1) and must be easy for the BA/HR/PM owners to review (FR8).
- **Decision** — Copy the lists into `lib/ingredientMap.ts` as typed constants, with a header comment naming each source file and version, and an exported unreviewed marker.
- **Consequences** — Positive: pure, synchronous, works the same in tests, server and browser; TypeScript checks every ID. Negative: if the team's files change, the module must be updated by hand. Neutral: the files could be committed later and the constants generated from them.
- **Alternatives Rejected** — Committing the JSON files and importing them at runtime: needs the files in the repo (they are not) and loses compile-time checking of IDs. Reading the files at runtime: forbidden by NFR1.
- **Security and compliance** — None.

## ADR-003: The concern type lives in this module for now

- **Status:** Accepted
- **Context** — No TypeScript type for the nine SPEC §8 concern values exists; the contract task (A1, `lib/contract.ts`) that should define it is in progress (requirements FR2.1, Q5).
- **Decision** — Define the concern type and list in `lib/ingredientMap.ts`; A1's contract may later re-export or replace it.
- **Consequences** — Positive: B2 is not blocked by A1. Negative: until A1 lands, two definitions could drift if A1 defines its own copy (recorded as an open question in requirements.md). Neutral: switching to an import from `lib/contract.ts` later is a one-line change.
- **Alternatives Rejected** — Waiting for A1 (blocks B2 and B3 today); creating `lib/contract.ts` now (it is Naveen's task and frozen-contract territory).
- **Security and compliance** — None.
