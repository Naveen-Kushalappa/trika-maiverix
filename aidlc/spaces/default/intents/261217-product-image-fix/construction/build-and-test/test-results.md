# Test Results

## Build status

**PASS** — Next.js 16.5.1 Turbopack build succeeded, TypeScript check clean, 16 static pages generated.

## Unit test results

### Targeted regression (fix scope)

Command: `node --experimental-transform-types --test '__tests__/recommendations.test.ts'`

```
# tests 13
# pass 13
# fail 0
# duration_ms 215
```

New regression test passing: `productImageSrc returns an https:// URL unchanged (image-fix regression)`

### Full suite

Command: `npm test`

```
# tests 317
# pass 317
# fail 0
# duration_ms 4308
```

All tests green. Existing suite remains unbroken.

## Lint

Command: `npm run lint`

**PASS** — 12 warnings, 0 errors, exit 0. The binary was previously broken (file copy instead of symlink); repaired by running `npm ci` during the halt-and-ask recovery. Warnings are pre-existing unused `eslint-disable` directives in `app/upload/page.tsx` — not introduced by this change.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| BT-1 | Testing Contract — scope floor: targeted regression | Regression test covers the bug | 1 new test passes | `__tests__/recommendations.test.ts`, regression test | build-and-test | Met |
| BT-2 | Testing Contract — scope floor: existing suite green | 0 failures in full suite | 0 failures, 317 pass | `npm test` exit 0 | build-and-test | Met |
| BT-3 | team.md — `npm run lint` must pass before PR | Lint exits 0 | 0 errors, 12 warnings (pre-existing), exit 0 | `npm run lint` exit 0 | build-and-test | Met |
| BT-4 | Testing Contract — CI obligation | CI runs tests before merge | Plan skips CI Pipeline | Plan has no ci-pipeline stage | N/A | N/A — plan runs no CI Pipeline |
