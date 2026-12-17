# Unit Test Instructions

New file: `__tests__/consentPageContent.test.ts` (plain `test()`, `node:assert/strict`, reads `app/consent/page.tsx` source by `readFileSync(new URL(...))`, matching project convention of reading page source as text since pages have no render harness):

1. FR3 — page source declares three checkbox `data-testid`s: `consent-checkbox-age`, `consent-checkbox-own-photo`, `consent-checkbox-process`.
2. FR3 — `handleContinue` (or the Continue button's `disabled` expression) requires all three state booleans, not just one.
3. FR3 — the existing `data-testid="consent-notice"` list is still present in the source (kept, not removed).
4. NFR2 — the full page source does not match `/opt[- ]?in|save my photo|withdraw|revoke/i` (banned-phrase check extended to the page, since `consent.test.ts`'s existing assertion only covers `CONSENT_NOTICE` in `lib/consent.ts`).

No new tests needed for FR1/FR2: existing `__tests__/pages.test.ts` FR3.3 (`/draft pending legal review/i` in terms) and FR3.4 (`DISCLAIMER` substring, `/AI-generated/`, `/100% accurate/` in disclaimer) already cover the hard constraints and must keep passing unmodified against the new content.
