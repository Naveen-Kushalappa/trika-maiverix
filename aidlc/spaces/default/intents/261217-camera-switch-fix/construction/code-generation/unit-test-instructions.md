# Unit Test Instructions

## Test framework

Node.js built-in `node:test` and `node:assert/strict`. No test framework or mocking library. `navigator.mediaDevices` is mocked on `globalThis` and restored in `finally`.

## How to run this unit's tests

```
node --experimental-transform-types --test '__tests__/cameraCapture.test.ts'
```

Run from the workspace root. Node 22+ required.

## Scope

Targeted regression for FR1: `openCamera` accepts a `facingMode` parameter and passes it to `getUserMedia`.

Covers:
- Default (`'environment'`): `getUserMedia` called with `{ facingMode: 'environment' }` (existing test 4, unchanged)
- Explicit `'user'`: `getUserMedia` called with `{ facingMode: 'user' }` (new regression test)

## Tests not automated

- FR2 (flip button UI interaction) — pages and browser-only components have no automated tests per team convention; verified by hand on Thursday
- NFR1 (flip latency < 1 s) — manual check on a device

## Notes

Full suite: `npm test`. Existing suite must remain green. No coverage floor.
