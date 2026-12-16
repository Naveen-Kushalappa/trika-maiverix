# Functional Design Questions — u2-concern-map

Most of this Unit is settled by the requirements (FR2 to FR6) and the contract (C3, C4). One point is open, and the contract review (findings R-04 and R-06) flagged it: how u2 gets the nine concern values from `lib/catalogue.ts` (contract C4 says u2 imports them rather than defining its own list), and how it skips a concern name that is not one of the nine at run time.

## Q1. [Developer] How should u2 import the concern values from `lib/catalogue.ts`?

Why it matters: tests and scripts run under plain `node`, so the import path must carry the `.ts` extension. TypeScript already rejects an unknown concern at compile time, but the requirements (assumption A2) want an unknown value at run time skipped, not a crash.

- A. Value import: `import { CONCERN_TYPES, type ConcernType } from './catalogue.ts';` and skip any name not in `CONCERN_TYPES`
- B. Type-only import: `import type { ConcernType } from './catalogue.ts';` and skip any name that is not a key of u2's own tables
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
