# Unit Test Instructions: Responsive Layout and Tighter Spacing

Strategy: Minimal, test-after, express scope. About 7 new tests in one file. There is no browser or DOM tooling in this project, so the tests check the shared class strings and read page files as text.

## Framework and setup

- Runner: Node's built-in `node:test` with `assert/strict`. No new dependency.
- `scripts/run-tests.mjs` adds `--experimental-transform-types` only where the installed Node accepts it. The `package.json` `test` script still carries the flag unconditionally and fails on Node 26, so use the runner below.
- Prerequisite: `npm install` done once.

## Commands (this work only, run from the workspace root)

```bash
node scripts/run-tests.mjs __tests__/layout.test.ts
```

Full suite, to confirm the existing 47 tests stay green:

```bash
node scripts/run-tests.mjs
```

## What is tested (one test per requirement group, happy path per component)

| File | Covers |
|------|--------|
| `__tests__/layout.test.ts` | FR2.1 to FR2.4 and FR3.1 the exported class strings stay within the spacing limits (page padding, gaps, 16px side padding, `max-w-3xl`, card `space-y-4`, `max-w-sm sm:max-w-md`); FR1.2, FR1.3, FR3.2, FR3.3 no `flex-1` on a `main`, no `justify-center`, no `bg-zinc-50`, no `sm:px-16`, no `py-12`/`py-16`, no `space-y-6`/`space-y-8` on the homepage, content pages and the four app pages; each page uses `PAGE_MAIN_CLASS` or `CARD_MAIN_CLASS`; `layout.tsx` keeps exactly one `flex-1`; FR4.3 and FR5.2 footer typo fixed and links have `min-h-11`; FR4.4 `StepIcon` sizes `h-12 w-12 sm:h-16 sm:w-16` |

The existing tests in `site.test.ts` and `pages.test.ts` are not edited: they look for strings (`btn-get-started`, `<StepIcon`, `<SiteHeader`, `export const metadata` and similar) that this work keeps.

## Coverage target

No line-coverage floor applies (express scope, Minimal strategy). The aim is every requirement group with a check and all 47 existing tests staying green.

## Mocking and test data

None. The tests import `lib/site.ts` and read files with `node:fs`.

## Not covered by these tests (manual, listed for Build and Test)

- How the pages look at 320, 640, 1024 and 1440px, and that no page scrolls sideways (FR4.1).
- That the header wraps cleanly below 640px (FR4.2).
- Light and dark colours, focus outlines and contrast unchanged (NFR1, NFR2).
