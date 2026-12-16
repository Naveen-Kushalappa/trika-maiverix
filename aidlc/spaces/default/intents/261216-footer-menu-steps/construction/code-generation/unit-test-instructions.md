# Unit Test Instructions: Footer Links, Header Menu and Step Icons

Strategy: Minimal, test-after, express scope. About 13 tests across two files. There is no browser or DOM tooling in this project, so tests check plain data and read page files as text.

## Framework and setup

- Runner: Node's built-in `node:test` with `assert/strict`. No new dependency.
- `scripts/run-tests.mjs` adds `--experimental-transform-types` only where the installed Node accepts it. The `package.json` `test` script still carries the flag unconditionally and fails on Node 26, so use the runner below.
- Prerequisite: `npm install` done once (the repo already has `node_modules`).

## Commands (this work only, run from the workspace root)

```bash
node scripts/run-tests.mjs __tests__/site.test.ts __tests__/pages.test.ts
```

Full suite, to confirm the existing tests stay green:

```bash
node scripts/run-tests.mjs
```

## What is tested (one test per requirement, happy path per component)

| File | Covers |
|------|--------|
| `__tests__/site.test.ts` | FR1.1 and FR1.2 header links and order, no Home or How it works; FR2.1 footer links and order; FR2.2 copyright line and disclaimer text unchanged; FR3.6 every link target has a page; FR4.1 to FR4.4 homepage uses `StepIcon`, keeps `how-it-works` and `btn-get-started`, drops the text list; FR4.2 and FR4.3 `StepIcon` is inline SVG, `aria-hidden`, no image file or `next/image` |
| `__tests__/pages.test.ts` | FR3.1 FAQ questions; FR3.2 About Us wording and no invented contact details; FR3.3 Terms draft notice; FR3.4 Disclaimer sentence; FR3.5 Privacy covers every consent line, links to `/consent`, is not a client page and never calls `clearConsent`; FR3 each route file has a "| DailyFace" title and renders `ContentPage` |

## Coverage target

No line-coverage floor applies (express scope, Minimal strategy). The aim is every requirement with a check, and the 28 existing tests plus the 8 earlier site tests staying green.

## Mocking and test data

None. The tests import plain modules (`lib/site.ts`, `lib/pages.ts`, `lib/consent.ts`) and read files with `node:fs`.

## Not covered by these tests (manual, listed for Build and Test)

- Layout at 320 px, no sideways scrolling, six footer links wrapping (NFR2).
- Keyboard focus outlines and WCAG AA contrast in light and dark mode (NFR1, NFR3).
- The step icons looking right in a row and wrapping (FR4.5).
- `npm run build` shows the five new routes prerendered (NFR4).
