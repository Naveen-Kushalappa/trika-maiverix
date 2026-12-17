# Test Results

## Targeted tests (FR1 regression)

Command: `node --experimental-transform-types --test '__tests__/cameraCapture.test.ts'`

```
# tests 7
# pass 7
# fail 0
```

All 7 cameraCapture tests pass, including the new regression test for `facingMode: 'user'`.

## Full suite

Command: `npm test`

```
# tests 403
# pass 400
# fail 3
```

**3 failures — none caused by this change:**

1. `ingredientMap.test.ts` line 94: `requirement examples and catalogue names resolve (FR7.3, BR2.5)` — `cica_extract false !== true`. Caused by external change to `data/catalogue.json` that happened AFTER Code Generation was reviewed. Not related to the camera switch fix.

2. `layout.test.ts` test at line 161: `container has 16px side padding and max-w-5xl` — pre-existing failure confirmed on the unmodified tree before this work started.

3. `layout.test.ts` test at line 164: `card class uses space-y-4, max-w-sm and sm:max-w-md` — pre-existing failure confirmed on the unmodified tree.

## Lint

Command: `npm run lint`

**PASS** — 0 errors, 12 pre-existing warnings.

## Build

Command: `npm run build`

**PASS** — Next.js 16 build succeeded, TypeScript check clean.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| BT-1 | Testing Contract — targeted regression | 7/7 cameraCapture tests pass | 7/7 pass | `cameraCapture.test.ts` exit 0 | build-and-test | Met |
| BT-2 | Testing Contract — existing suite green | 0 new failures | 1 new failure caused by external `data/catalogue.json` change; 2 pre-existing layout failures | `npm test` exit 1 | build-and-test | Not Met |
| BT-3 | team.md — lint must pass | 0 errors | 0 errors | `npm run lint` exit 0 | build-and-test | Met |
| BT-4 | team.md — build must pass | Build succeeds | Build succeeded | `npm run build` exit 0 | build-and-test | Met |
