# Requirements: About Us Content

## Revision on 2026-12-17

The product owner supplied a second version of the copy after this work was finished. It replaces FR1.1 to FR1.5, and the limits on lists, links, layout and contact details below no longer apply. The current text is in `lib/pages.ts` and its exact wording is checked in `__tests__/pages.test.ts`. One phrase differs from the supplied copy: "share it" is written as "share it publicly or with other users", as in the consent notice, because photos are sent to the AI provider for analysis.

## Intent Analysis

Replace the draft About Us text with the copy the product owner supplied, so visitors learn what DailyFace does, why it exists, its limits, how photos are treated and who makes it. This is a text change to one page of an existing app; layout and behaviour stay as they are.

## Functional Requirements

### FR1: About Us shows the supplied copy

- **FR1.1** The main heading stays "About Us", and the first paragraph under it is the supplied intro, word for word: "DailyFace helps you understand your skin in plain, simple language. Upload a face photo and get cosmetic skin insights and guidance, so you can make more confident choices about the skincare products you use." (Source: request, Q1. The standalone "DailyFace" line is not shown.)
- **FR1.2** The page has exactly these five section headings, in this order: "What DailyFace does", "Our mission", "Important note", "Your privacy", "Who we are". (Source: request)
- **FR1.3** "What DailyFace does" shows the three supplied points, word for word, as three separate paragraphs. (Source: request, Q2)
- **FR1.4** "Our mission", "Important note" and "Your privacy" each show the supplied text word for word. "Privacy Policy" links to `/privacy`, the same page as the Privacy menu link. (Source: request; Q3 chose plain text, changed by a later request on 2026-12-17)
- **FR1.5** "Who we are" shows "DailyFace is developed by Trika Technologies." The old sections ("What DailyFace is", "Who makes it") and the "Contact details will be added here later" line are gone. (Source: request)

### FR2: The automated check matches the new copy

- **FR2.1** The About Us test checks the new intro, headings and maker sentence in place of the old phrase "DailyFace by Trika Technologies", and still checks that the page has no invented contact details. (Source: code scan; the supplied maker sentence does not contain the old phrase)

## Non-Functional Requirements

- **NFR1** No other page changes: the text of FAQ, Terms, Disclaimer and Privacy, the shared page layout, and the footer copyright line are the same before and after. (Source: the request names only About Us)
- **NFR2** The full test suite, lint and production build pass. (Source: team rule)

## Constraints

- The text stays in `lib/pages.ts`, which holds plain data with no React.
- No new dependency and no new styling.
- One line is added to SPEC.md section 15 for this change. (Source: team rule)
- The change reaches `main` through a reviewed pull request.

## Assumptions

- The supplied wording is final and is used as written, including "Privacy Policy" although the page is titled "Privacy". The product owner saw that difference in Q3.

## Out of Scope

- Bullets or inline links in the shared page layout.
- Renaming or rewriting the Privacy page.
- The menu link, browser tab title and contact details.

## Open Questions

- The new text points to the Privacy page for "how your data is used and stored". That page covers photos only and says they are not stored; it does not mention that the photo is sent to an outside AI provider for analysis. Whether to extend the Privacy page is a separate decision for the team.
