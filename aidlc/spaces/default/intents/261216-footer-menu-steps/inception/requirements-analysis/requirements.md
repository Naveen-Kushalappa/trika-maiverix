# Requirements: Footer Links, Header Menu and "How it works" Step Images

## Intent Analysis

The person wants three changes to the DailyFace header, footer and homepage. [desc]

1. The footer gets the links FAQ, Privacy, About Us, Terms & Conditions, Disclaimer and Get Started. [desc]
2. The header menu drops Home and How it works and gains About Us, so it holds About Us, Privacy and Get started. [desc]
3. The homepage "How it works" section shows its four steps as images instead of text. [desc]

Today the header links are Home, How it works, Privacy and Get started, the footer links are Home and Get started, and "How it works" is a plain text list. Only `/`, `/consent`, `/upload/guide`, `/upload` and `/report` exist. There is no FAQ, About Us, Terms, Disclaimer or Privacy page, and Privacy points at the consent page, which clears earlier consent when it opens. [scope]

The person chose to build the missing pages with draft text, give Privacy its own page, and use numbered icons for the steps. [Q1] [Q2] [Q3]

Type: enhancement of existing code. Scope: header and footer links, five new content pages, and the homepage steps. Complexity: standard for an express run, because the pages need written text.

## Functional Requirements

### FR1. Header menu

- FR1.1: The header menu shall show these links, in this order: About Us (`/about`), Privacy (`/privacy`), Get started (`/consent`). [desc] [Q2]
- FR1.2: The header menu shall not contain Home or How it works. The brand "DailyFace" shall still link to the homepage (`/`). [desc]
- FR1.3: Get started shall keep its button look; its look shall not depend on the label text. [scope]

### FR2. Footer links

- FR2.1: The footer shall show these links, in this order: FAQ (`/faq`), Privacy (`/privacy`), About Us (`/about`), Terms & Conditions (`/terms`), Disclaimer (`/disclaimer`), Get Started (`/consent`). [desc] [Q1] [Q2]
- FR2.2: The footer shall keep the copyright line and the disclaimer sentence it has today, and shall no longer list Home as a link. [desc, assumption]

### FR3. New pages

Each new page shall sit inside the shared header and footer, have one main heading, a page title of the form "<Page name> | DailyFace", and readable light and dark colours. Their text is draft text written by this work for the person to review. [Q1]

- FR3.1: A FAQ page (`/faq`) shall answer these questions in short form: what DailyFace does, whether the photo is stored, whether the result is medical advice, how accurate the result is, and why consent is asked for each photo. [Q1]
- FR3.2: An About Us page (`/about`) shall say what DailyFace is and who makes it ("DailyFace by Trika Technologies"), and shall invent no address, email or phone number. [Q1]
- FR3.3: A Terms & Conditions page (`/terms`) shall carry draft terms on use of the service, cosmetic guidance only, accuracy, acceptable use and changes to the terms, and shall state on the page that it is a draft pending legal review. [Q1]
- FR3.4: A Disclaimer page (`/disclaimer`) shall show the sentence "DailyFace gives cosmetic guidance, not a medical diagnosis." and say that results are AI-generated and may not be 100% accurate. [Q1]
- FR3.5: A Privacy page (`/privacy`) shall explain how the photo is used in the same terms as the consent page: used only to analyse the skin, not stored (used for the one analysis, then discarded), never shared publicly or with other users, never used to train AI models, and consent asked again for each photo. It shall link to the consent page. Opening it shall not clear a visitor's consent. [Q2]
- FR3.6: Every link in the header and footer shall go to a page that exists. [scope]

### FR4. "How it works" steps as images

- FR4.1: The homepage "How it works" section shall show the four steps as numbered icons, 1 to 4, each with its step title under the icon: agree to how your photo is used, follow the photo guide, upload or take a photo, read your skin report. [Q3]
- FR4.2: The icons shall be local SVG graphics (no outside image source, no new dependency). [Q3]
- FR4.3: Each icon shall be hidden from screen readers when the step title next to it says the same thing, so the step is read once. [assumption]
- FR4.4: The section shall keep the anchor `how-it-works`. [scope]
- FR4.5: The four steps shall sit in a row on wide screens and wrap on narrow ones, with no sideways scrolling at 320 px. [assumption]

## Non-Functional Requirements

- NFR1 (Accessibility): The menu and footer links shall be real links reachable by keyboard with a visible focus outline, inside labelled `nav` landmarks. Text shall meet WCAG AA contrast (4.5:1) in light and dark mode.
- NFR2 (Responsive): The header, the footer with six links, the five new pages and the steps shall show with no sideways scrolling at 320 px width and up.
- NFR3 (Theme): New markup shall follow the existing light and dark colours and add no second theme system.
- NFR4 (Build): `npm run build` shall pass with Cache Components on, with the new routes prerendered. `npx tsc --noEmit` shall report no errors in changed files.
- NFR5 (No regression): The existing tests shall pass, with the link assertions in `__tests__/site.test.ts` updated to the new menu and footer. No new runtime dependency shall be added.

## Constraints

- Next.js 16.5.1 with `cacheComponents` on, React 19, Tailwind v4, TypeScript. Anything that reads the current time stays inside a cached component, as `Copyright.tsx` does.
- No logo or step image files exist; the step icons are drawn here as SVG.
- The consent page's behaviour (clearing consent when it opens) is not changed by this work.

## Assumptions

- A1: The text of the FAQ, About Us, Terms & Conditions, Disclaimer and Privacy pages is written by this work from SPEC.md and the consent notice. The person has not supplied it, and none of it is legal advice. [assumption]
- A2: The Privacy link in both the header and the footer goes to `/privacy`, and the header menu keeps the order About Us, Privacy, Get started. [assumption]
- A3: "Get Started" in the footer goes to `/consent`, as the header button does. [assumption]
- A4: The footer links are laid out in the order the person listed them. [assumption]
- A5: The step titles are the text already on the homepage; only the presentation changes. [assumption]

## Out of Scope

- Legal review of the Terms & Conditions and Privacy text.
- A contact form, an email address, a phone number or a postal address.
- The logo graphic.
- A phone hamburger menu.
- Changing the consent, upload, guide or report pages, including the consent page's clearing of consent when it opens.
- Translating any page.

## Open Questions

- Who should review and sign off the Terms & Conditions and Privacy text before launch?
- Is there a contact point (email or form) to add to About Us and the FAQ later?

## Sources

- [desc] Initial description: "FAQ Privacy About Us Terms & Conditions Disclaimer Get Started make these chnages. Also in menu remove home, how it works . Add About Us in header menu. In home page, how it works section instead of text add steps as image"
- [scope] Workflow-selected scope: express. Current code as read by Reverse Engineering (`lib/site.ts`, `app/_components/`, `app/page.tsx`).
- [Q1] Four pages with draft text. [Q2] A new Privacy page (the person chose it after asking which was recommended). [Q3] Numbered icons. All in `requirements-analysis-questions.md`.

## Assumptions & Open Questions

Assumptions A1 to A5 and the two open questions are listed above. None blocks the next stage.
