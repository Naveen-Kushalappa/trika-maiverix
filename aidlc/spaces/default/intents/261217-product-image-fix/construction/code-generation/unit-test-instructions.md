# Unit Test Instructions

## Test framework

Node.js built-in `node:test` and `node:assert/strict`. No additional test framework or mocking library.

## How to run this unit's tests

```
node --experimental-transform-types --test '__tests__/recommendations.test.ts'
```

Run from the workspace root. Node 22+ required.

## Scope

Tests the targeted regression for the `productImageSrc` bug: external `https://` URLs must return the URL itself, not null.

## Expected coverage targets

No minimum coverage floor (team policy for hackathon). The targeted regression covers:
- Happy path: `productImageSrc` returns an `https://` URL unchanged
- Happy path: `productImageSrc` returns an `http://` URL unchanged  
- Existing happy path: `productImageSrc` returns in-app paths unchanged
- Existing edge cases: `productImageSrc` still returns null for non-url/non-path values, `//host`, data URIs, paths without leading `/`, query strings, trailing spaces

## Mocking / test data

No mocking needed — `productImageSrc` is a pure function.

## Notes

The full project test suite is `npm test` (runs every `__tests__/**/*.test.ts`). The existing suite must remain green after the change. Build and Test checks the full suite.
