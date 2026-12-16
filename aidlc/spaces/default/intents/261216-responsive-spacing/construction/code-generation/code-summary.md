# Code Summary: Responsive Layout and Tighter Spacing

## Files created

- `__tests__/layout.test.ts`: 9 tests (4 on the shared class strings, 5 on page files read as text).

## Files modified

- `lib/site.ts`: exports `CONTAINER_CLASS`, `PAGE_MAIN_CLASS`, `CARD_MAIN_CLASS` and `CARD_CLASS`, written as whole literal class strings.
- `app/page.tsx`: outer div removed; `main` uses `PAGE_MAIN_CLASS`; hero `gap-4`; heading `text-2xl sm:text-3xl`; steps grid `gap-3`.
- `app/_components/ContentPage.tsx`: outer div and white card removed; `main` uses `PAGE_MAIN_CLASS`; header and sections `gap-2`.
- `app/_components/SiteHeader.tsx`: inner row uses the shared container, `py-2`, `gap-x-4 gap-y-1`.
- `app/_components/SiteFooter.tsx`: shared container, `gap-2 py-4`; double-space typo fixed; links `inline-flex min-h-11 items-center sm:min-h-0`.
- `app/_components/StepIcon.tsx`: `h-12 w-12 sm:h-16 sm:w-16`.
- `app/consent/page.tsx`, `app/upload/guide/page.tsx`, `app/upload/page.tsx`, `app/report/page.tsx`: `main` uses `CARD_MAIN_CLASS`, the card uses `CARD_CLASS` (`space-y-4`); no handler, state or text changed.
- `app/layout.tsx`: unchanged; it already has the single `flex-1` wrapper.

## Decisions

- The spacing now lives in four shared strings, so every page, the header and the footer share one width and one side padding and the tests check the limits in one place.
- Pages start at the top of the content area: the stretched `flex-1` wrappers, `justify-center`, the white card and the 64px side padding are gone.
- `PAGE_MAIN_CLASS` and `CARD_MAIN_CLASS` repeat the container tokens as full literals instead of being built from `CONTAINER_CLASS`, so Tailwind sees whole class names; a test checks both contain `px-4` and `max-w-3xl`.
- Header nav list `gap-y-2` became `gap-y-1` to fit the tighter header.

## Tests

56 of 56 pass with `node scripts/run-tests.mjs` (47 existing, 9 new). `npx tsc --noEmit` clean. `npm run build` passes, all routes still prerendered, and the built CSS contains the new classes. Whole-project eslint shows 2 errors and 9 warnings, all in files this work did not change in a way that adds findings (`app/report/page.tsx`, `app/upload/guide/page.tsx`, `__tests__/cameraCapture.test.ts`).

## Written but not run / not verified

- No browser checks at 320, 640, 1024 and 1440px: sideways scrolling, header wrapping, light and dark appearance (FR4.1, FR4.2, NFR1, NFR2).
- `npm test` still fails on Node 26 (old flag in `package.json`, the person's file).

## Deviations from the plan

- The two main-class constants are full literals rather than concatenations (see Decisions).
- 9 tests instead of about 7.
- Header nav `gap-y-1`, as noted above.
