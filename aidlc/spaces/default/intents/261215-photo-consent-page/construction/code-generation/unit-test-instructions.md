# Unit Test Instructions: Consent Before Photo Upload

## Framework

Built-in `node:test` with `--experimental-transform-types`, as in the existing `__tests__/` files. No new dependencies and no test configuration file.

## Run this work's tests

```bash
node --experimental-transform-types --test __tests__/consent.test.ts
```

The whole existing suite stays green and runs with `npm test`.

## Tests (9, minimal strategy)

| # | Test | Requirement |
|---|---|---|
| 1 | giving consent makes `hasConsent` true | FR2.1 |
| 2 | `hasConsent` is false on empty storage | FR3.1 |
| 3 | `hasConsent` is false for malformed stored JSON | edge case |
| 4 | `hasConsent` is false for an older notice version | edge case |
| 5 | `clearConsent` removes consent | FR2.2 |
| 6 | stored entry has a time and a notice version | FR2.3 |
| 7 | notice says analysis only, not stored, not medical advice | FR1.2 |
| 8 | notice has no storage opt-in and no withdraw wording | FR1.5, FR1.6 |
| 9 | giving consent leaves other keys such as `df_analysis` alone | NFR1 |

## Coverage target

No project-wide coverage floor is set for the `express` scope. The consent module is expected to be fully exercised by these tests; Build and Test checks that the existing suite still passes.

## Mocking

Tests pass a small in-memory object with `getItem`, `setItem` and `removeItem` instead of the browser's `sessionStorage`. No other mocks.

## Test data

Fixed times such as `new Date('2026-12-15T10:00:00Z')` passed into `giveConsent`. No files or network.

## Manual checks (page behaviour, run in a browser)

- Open `/upload` directly with no consent: you land on `/consent`.
- On `/consent`, Continue is disabled until the box is ticked, then it opens `/upload/guide`.
- After an analysis, open `/upload` again: you land on `/consent`.
- From the report page, "Analyse another photo" and "Start over" go to `/consent`.
- On a phone-sized screen in Chrome, the box and button work by touch and keyboard.
