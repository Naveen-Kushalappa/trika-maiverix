# Code Summary: Consent Before Photo Upload

## Files created

- `lib/consent.ts`: pure consent rules (`giveConsent`, `hasConsent`, `clearConsent`, `CONSENT_NOTICE`), kept in `sessionStorage` under `df_consent`
- `app/consent/page.tsx`: the consent page; unticked "I agree" box, Continue disabled until ticked
- `app/_components/ConsentGuard.tsx`: sends visitors without consent to `/consent`
- `__tests__/consent.test.ts`: 9 unit tests

## Files modified

- `app/upload/page.tsx`: wrapped in `ConsentGuard`; consent is checked before the file chooser, camera, file handling and submit; consent is cleared just before the photo is sent
- `app/upload/guide/page.tsx`: wrapped in `ConsentGuard`; privacy sentence replaced by a pointer to the consent page
- `app/report/page.tsx`: "Start over" and "Analyse another photo" now go to `/consent`
- `app/page.tsx`: one "Get started" link to `/consent`

## Key decisions

- Consent is cleared when the analysis request is sent. A failure before that (face check, resize) keeps consent so the same photo can be retried; a failed request needs fresh consent.
- If browser storage is unavailable, consent counts as missing and the consent page shows an error.
- Two extra `data-testid` values were added on the upload page.

## Tests

- 9 new tests in `__tests__/consent.test.ts`: all pass (run without `--experimental-transform-types`).
- Existing suite: 27 of 27 tests pass with the flag dropped.
- `npx tsc --noEmit`: clean.
- `npm run lint`: 154 problems repo-wide that were there before; the new files lint clean. Two errors remain on lines this work did not change (`app/report/page.tsx:28`, `app/upload/guide/page.tsx:41`).

## Tests written but not executed

- `npm test` as written and the unit-scoped command with `--experimental-transform-types` could not run: the installed Node (v26.13.1) rejects that flag. This predates the work.
- Browser checks in `unit-test-instructions.md` (redirects, disabled button, phone layout) have not been run; there is no DOM test tooling.

## Deviations from the plan

- None in scope; the extra test ids and storage error handling are small additions.
