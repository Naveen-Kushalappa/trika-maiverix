# Requirements — Terms, Disclaimer & Consent content

## Sources

- [desc] Initial description: full drafted Terms & Conditions, Disclaimer, and consent-page copy supplied verbatim by the user, to replace the current minimal drafts, reusing Privacy's existing list/highlight/boldLead rendering.
- [memory:reverse-engineering] `aidlc/spaces/default/intents/261217-legal-pages-content/inception/reverse-engineering/developer-scan.md`.

## Requirements

- **FR1** — `PAGES.terms` in `lib/pages.ts` must contain the full supplied Terms & Conditions text (service description, not medical advice, age 18+, photo rules, acceptable use, accuracy, product choices, IP, availability, limitation of liability, changes, governing law, contact), rendered via the existing `ContentPage` component with no changes to that component. [desc]
  - Pass/fail: `/terms` renders every supplied section heading and body text.
- **FR2** — `PAGES.disclaimer` must contain the full supplied Disclaimer text (not a medical service, see a professional if..., AI results can be wrong, skincare products, no guarantees), using `list`/`boldLead` styling for the bulleted "See a professional if you notice" section, consistent with Privacy's pattern. [desc]
  - Pass/fail: `/disclaimer` renders every supplied section; the existing `DISCLAIMER` constant (from `lib/site.ts`) usage in this page is preserved per FR3.4's existing test constraint.
- **FR3** — The consent page (`app/consent/page.tsx`) copy is updated to the supplied wording ("What we do with your photo", "What your report is, and is not"), and its confirmation control is changed from one checkbox to **three** checkboxes (18+, own photo, processing agreement — read Privacy/Terms/Disclaimer), with the "Continue" button staying disabled until all three are ticked. The existing `<ul data-testid="consent-notice">` list that renders `CONSENT_NOTICE` verbatim is **kept on the page**, nested under the new "What we do with your photo" heading (it already matches that heading's supplied bullet content), so FR3.5's existing regression keeps a live render to check against; it is not duplicated or removed. [desc] [Q:resolved]
  - Pass/fail: the consent page renders three distinct checkboxes with the supplied labels; Continue is disabled unless all three are checked, enabled once all three are checked; `[data-testid="consent-notice"]` is still present and still renders every `CONSENT_NOTICE` line verbatim.
- **NFR1** — `CONSENT_NOTICE` (`lib/consent.ts`) and the FR3.5 regression test (every `CONSENT_NOTICE` line appears verbatim in the privacy page) must keep passing: no change to `CONSENT_NOTICE`'s existing lines is required by this intent, so it is left untouched. [memory:reverse-engineering]
- **NFR2** — `consent.test.ts`'s existing phrase-group assertions check `CONSENT_NOTICE` in `lib/consent.ts` only, not the consent page's JSX. Since FR3 adds new page-level wording (headings, checkbox labels) outside `CONSENT_NOTICE`, Code Generation must manually avoid the banned phrases (`opt-in`/`opt in`, `save my photo`, `withdraw`, `revoke`) in that new JSX text, and a new assertion in `__tests__/consent.test.ts` (or a page-level test file) must check the consent page's rendered text for the same banned phrases, since the existing test has no reach there. [memory:reverse-engineering] [Q:resolved]
- **NFR3** — `about` and `faq` entries in `lib/pages.ts` are not touched. [memory:reverse-engineering]

## Assumptions & Open Questions

None. Two gaps an advisory review raised are resolved above: FR3 now states explicitly that the existing `CONSENT_NOTICE` list is kept (nested under the new heading, not removed or duplicated), and NFR2 now states the banned-phrase check must be extended with a new page-level test, since the existing `consent.test.ts` assertions do not reach new JSX text. The reverse-engineering scan also flagged a mismatch between the current single-checkbox consent flow and the supplied three-checkbox draft; resolved in FR3 (adopt the three-checkbox design, since that is the content the user supplied for this task).
