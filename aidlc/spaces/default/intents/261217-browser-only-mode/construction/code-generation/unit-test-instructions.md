# Unit test instructions — Browser-only mode

> **Written after development.** The tests already existed (commit `ad4bc71`); these instructions describe how to run them.

Test file: `__tests__/browserAnalysis.test.ts` (5 tests, `node:test`).

## Run

```bash
node --experimental-transform-types --test __tests__/browserAnalysis.test.ts
```

The whole suite: `npm test`.

## What each test covers

| Test | Requirements |
|---|---|
| a clean browser result gives no concerns and passes the recommend validator | FR2.3, FR2.5, FR2.6, NFR3 |
| present findings map to section 8 concern types; unknown zones are dropped | FR2.2 |
| severe acne sets the referral flag; bad input gives null | FR2.1, FR2.4 |
| the vision model is skipped only for the browser flag with a usable browser result | FR1.1, FR1.3 |
| every other case keeps the AI path: flag off, no browser result, unusable result | FR1.2, FR1.3 |

## Pass criteria

All 5 pass; the existing suite stays green.
