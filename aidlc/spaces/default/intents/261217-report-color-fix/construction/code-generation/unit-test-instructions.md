# Unit Test Instructions — Report color-token fix

## Framework and setup

No new test framework or dependency. Uses the project's existing `node:test`
+ `node:assert/strict` setup (Node 22+), the same convention as every other
`__tests__/*.test.ts` file: plain `test()` calls, no `describe`, read files by
relative path.

## Exact command (scoped to this unit's test file only)

```bash
node --experimental-transform-types --test '__tests__/brand-colors.test.ts'
```

Run from the workspace root. This is the exact, unit-scoped command Build and
Test will also run; it touches no other test file.

## What the tests cover

One `node:test` file, `__tests__/brand-colors.test.ts`, reading each touched
file's source as plain text (`node:fs/promises` `readFile`) and asserting
(`node:assert/strict` `doesNotMatch` / `ok`) that none of the raw Tailwind
color classes this fix removes are present:

| Test | File checked | Asserts absence of |
|---|---|---|
| 1 | `app/report/page.tsx` | `red-100`, `yellow-100`, `gray-100`, `purple-100`, `zinc-` (the "Skin analysis" block's raw colors) |
| 2 | `app/_components/ContentPage.tsx` | `zinc-`, `text-black` |
| 3 | `app/_components/Copyright.tsx` | `zinc-` |
| 4 | `app/_components/SiteFooter.tsx` | `zinc-` |
| 5 | `app/_components/SiteHeader.tsx` | `zinc-` |
| 6 | `app/privacy/page.tsx` | `zinc-` |
| 7 | `app/upload/page.tsx` | `zinc-` |
| 8 | (combined) `app/report/page.tsx` still contains `bg-brand-soft`/`bg-accent-soft` (positive check that the severity-token mapping was actually applied, not just that raw colors were removed) |

This is the Minimal strategy's happy-path floor (one test per touched
component) plus the bugfix scope's targeted regression (tests 1 and 8 are the
regression for the specific reported bug) — 8 tests total.

## Expected coverage

No project-wide line-coverage floor is set for this hackathon (`team.md`:
"Coverage: no minimum... CI is the only gate added"). This file's command
covers only the new regression test; the full-suite coverage (if any CI step
adds one later) is Build and Test's concern, not this unit's.

## Mocking / stubbing

None needed — these are static source-text assertions, no rendering, no
browser APIs, no network.

## Test data management

None — each test reads the real source file it is about; no fixtures.
