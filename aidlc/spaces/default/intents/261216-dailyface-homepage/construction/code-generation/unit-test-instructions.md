# Unit Test Instructions: DailyFace Homepage

## Test framework

`node:test` with the project's runner script `scripts/run-tests.mjs`. It adds `--experimental-transform-types` only when the installed Node supports that flag. No new dependency and no new configuration.

## Run this work's tests

Run from the workspace root:

```
node scripts/run-tests.mjs __tests__/site.test.ts
```

The full suite (28 existing tests plus this work's) is run by Build and Test with `npm test`.

## Tests (Minimal strategy: one per requirement that needs no browser, about 8)

| # | Checks | Requirement |
|---|--------|-------------|
| 1 | Header links are Home `/`, How it works `/#how-it-works`, Privacy `/consent`, Get started `/consent`, in that order | FR2.3 |
| 2 | Footer links are Home `/` and Get started `/consent` | FR3.3 |
| 3 | `copyrightLine(2026)` is "© 2026 DailyFace by Trika Technologies. All rights reserved." | FR3.1 |
| 4 | The disclaimer reads "DailyFace gives cosmetic guidance, not a medical diagnosis." | FR3.2 |
| 5 | App name is "DailyFace" and the description is not the create-next-app text | FR5.1 |
| 6 | Every link target starts with `/`, so no external or dead link | FR2.3, FR3.3 |
| 7 | `app/page.tsx` has no starter content and keeps `btn-get-started` linking to `/consent` | FR4.2, FR4.4 |
| 8 | `app/layout.tsx` renders `SiteHeader` and `SiteFooter` | FR1.1 |

## Expected coverage

No coverage floor applies (express scope, Minimal strategy). Every requirement that can be checked without a browser has a test. The rest is checked below.

## Mocking and test data

None needed. Tests 7 and 8 read the page files as text. There is no browser or DOM tooling in the project, and none is added.

## Checks that need a person and a browser (not automated)

These cover FR1.2, FR1.3, FR2.1, FR2.2, FR2.4, FR2.5, FR4.1, FR4.3, NFR1, NFR2 and NFR3. Run `npm run dev` and check:

- The header and footer show on `/`, `/consent`, `/upload/guide`, `/upload` and `/report`, and each page still works.
- The footer sits at the bottom of the window on a short page and below the content on a long one.
- At 320 px width the header links fit with no sideways scrolling.
- Tab moves through every link with a visible outline; dark mode keeps text readable.
- "How it works" in the header scrolls to that section from the homepage and returns to the homepage section from other pages.

## Build checks (run by this stage)

`npx tsc --noEmit`, `npm run build` (must pass with the current-year copyright), and `npx eslint` on the new and changed files.
