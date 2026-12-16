# Code Summary: DailyFace Homepage with Header and Footer

## Files created

- `lib/site.ts`: app name, description, disclaimer, copyright owner, header and footer links, "How it works" steps, and `copyrightLine(year)`. No React or Next imports, so `node:test` loads it.
- `app/_components/SiteHeader.tsx`: brand text "DailyFace" linking to `/` in one wrapper where a logo image can be added later, and the main navigation (Home, How it works, Privacy, Get started; Get started is a button).
- `app/_components/Copyright.tsx`: async server component with `'use cache'` and `cacheLife('days')` that renders the copyright line with the current year.
- `app/_components/SiteFooter.tsx`: copyright (inside `Suspense`), disclaimer, and footer links (Home, Get started).
- `__tests__/site.test.ts`: 8 tests.

## Files modified

- `app/layout.tsx`: header above and footer below the page content on every page; content sits in a `flex flex-1 flex-col` container; metadata now "DailyFace".
- `app/page.tsx`: starter page replaced by a heading, a short value proposition, the "Get started" button to `/consent` (`data-testid="btn-get-started"` kept) and a `how-it-works` section with four steps.

## Key decisions

- The footer year is read in a cached server component, because Next.js 16 with `cacheComponents` fails the prerender when an ordinary server component calls `new Date()`. The build now shows `/` with a 1 day revalidate and 1 week expire from that cache.
- Header and footer links, testids and wording come from one list in `lib/site.ts`, so components and tests share them.
- Homepage heading is "Welcome to DailyFace"; the value proposition is the app description plus "Share a photo and get a simple skin report in a few steps." This text was written here, not supplied, and needs the person's check.
- `app/report/page.tsx` still says "Daily Face" in its disclaimer, as out of scope in the requirements.

## Test coverage

Minimal strategy: 8 new unit tests in `__tests__/site.test.ts`, covering FR1.1, FR2.3, FR3.1, FR3.2, FR3.3, FR4.2, FR4.4 and FR5.1. Results: 8 of 8 pass; the full suite through `node scripts/run-tests.mjs` is 36 of 36 (28 existing, 8 new). `npx tsc --noEmit` is clean, `npx eslint` on the new and changed files is clean, and `npm run build` passes.

## Tests and checks not run

- Browser checks (the header and footer on every page, 320 px width, keyboard focus, dark mode, the "How it works" link from other pages): no browser or DOM tooling exists in the project. They are listed in `unit-test-instructions.md` and were not run.
- `npm test` does not run on this machine: the `test` script in `package.json` passes `--experimental-transform-types`, which Node v26.13.1 rejects. The earlier fix for this (a runner script) is in `scripts/run-tests.mjs`, but `package.json` on this branch points at the old command again. This predates this work and `package.json` was not changed.

## Deviations from the plan

None.
