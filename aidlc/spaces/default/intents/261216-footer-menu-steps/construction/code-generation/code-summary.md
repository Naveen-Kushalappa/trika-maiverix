# Code Summary: Footer Links, Header Menu and Step Icons

## Files created

- `lib/pages.ts`: draft text for FAQ, About Us, Terms, Disclaimer and Privacy (plain data).
- `app/_components/ContentPage.tsx`: shared page shell (one `h1`, intro, sections).
- `app/_components/StepIcon.tsx`: inline SVG numbered circle, `aria-hidden`.
- `app/faq/page.tsx`, `app/about/page.tsx`, `app/terms/page.tsx`, `app/disclaimer/page.tsx`, `app/privacy/page.tsx`: static server pages, title "<Name> | DailyFace".
- `__tests__/pages.test.ts`: tests for the page text and route files.

## Files modified

- `lib/site.ts`: `button` flag on `SiteLink`; new `NAV_LINKS` (About Us, Privacy, Get started) and `FOOTER_LINKS` (FAQ, Privacy, About Us, Terms & Conditions, Disclaimer, Get Started).
- `app/_components/SiteHeader.tsx`: button look comes from `link.button`, not the label.
- `app/page.tsx`: "How it works" shows four `StepIcon` items with the step title under each (1, 2 and 4 columns by width); anchor and Get started button kept.
- `__tests__/site.test.ts`: link tests updated; added route-exists, homepage-steps and `StepIcon` tests.

(`lib/site.ts`, the header, footer, `Copyright` and the site tests were still uncommitted from the earlier homepage work, so git lists them as new.)

## Decisions

- Privacy is its own static page that reuses `CONSENT_NOTICE`, so it cannot drift from the consent page and never clears consent.
- The page text is draft and mine; Terms & Conditions says on the page that it awaits legal review.
- Step icons are inline SVG: no image files, no `next/image`, no new dependency.

## Tests

47 of 47 pass with `node scripts/run-tests.mjs` (19 in the two files for this work). `npx tsc --noEmit` is clean. Eslint on the changed and new files shows 0 errors; a whole-project run reports 2 errors and 9 warnings in files this work did not touch (`app/report/page.tsx`, `app/upload/guide/page.tsx`, `__tests__/cameraCapture.test.ts`). `npm run build` passes and lists `/about`, `/disclaimer`, `/faq`, `/privacy` and `/terms` as prerendered static routes.

## Written but not run / not verified

- No browser checks: 320 px layout, focus outlines, contrast in light and dark mode, how the icons look in a row (NFR1 to NFR3, FR4.5).
- `npm test` still fails on Node 26 (old flag in `package.json`, the person's file).

## Deviations from the plan

None.
