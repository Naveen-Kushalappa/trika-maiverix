# Requirements: Responsive Layout and Tighter Spacing

## Intent Analysis

The person wants the DailyFace pages to work well at every screen width ("make this as responsive") and to fix the spacing: "currently its having too much whitespace and gap". [desc]

The code scan found where the extra space comes from. [scope]

- Every page sits in a column that grows to fill the screen height, and the page wrapper and the `main` element grow again inside it, so short pages are stretched. The homepage, the content pages (FAQ, About Us, Terms, Disclaimer, Privacy) and the consent, guide, upload and report pages all do this.
- The consent, guide, upload and empty-report pages centre a narrow card (`max-w-sm`) in that tall area, which leaves large blank bands above and below it.
- The homepage and content pages use 64px side padding from the `sm` breakpoint up, gaps of 32 to 48px between sections, and 48 to 64px of top and bottom padding.
- The header and footer use 16px side padding and no maximum width, while the pages use 24px and 64px, so left edges do not line up.
- Only two width breakpoints exist (`sm` and `lg`). There is nothing for tablet widths, and the app pages stay `max-w-sm` on every screen.
- The homepage and content pages have a `bg-zinc-50` outer wrapper and a `bg-white` `main`, which shows as side bands on wider screens.

Type: enhancement of existing code. Scope: spacing and layout classes on the shared layout, header, footer, homepage, content pages and the four app pages. No wording, link, route or behaviour changes.

## Functional Requirements

### FR1. Page height and wrappers

- FR1.1: A page shall be only as tall as its content plus the header and footer. On a screen taller than the content, the footer shall sit at the bottom of the screen and the extra space shall appear once, between the content and the footer, never as a stretched white card or as bands above and below a centred card.
- FR1.2: Only one element per page shall grow to fill the remaining height (the layout wrapper). The page wrapper and the `main` shall not also grow. [scope]
- FR1.3: Each page shall have one `main` element and no nested `main`. [scope]

### FR2. Spacing scale

- FR2.1: The top and bottom padding of a page's `main` shall be at most 16px (`py-4`) on screens narrower than 640px and at most 24px (`py-6`) from 640px up.
- FR2.2: The gap between sections on the homepage and the content pages shall be at most 16px (`gap-4`) below 640px and at most 24px (`gap-6`) from 640px up.
- FR2.3: The side padding of a page's `main`, the header and the footer shall be 16px (`px-4`) at every width. The 64px side padding shall be removed.
- FR2.4: The spacing between the elements of the consent, guide, upload and report cards shall be at most 16px (`space-y-4`).
- FR2.5: The header shall use at most 8px of top and bottom padding (`py-2`) and the footer at most 16px (`py-4`).

### FR3. Width and alignment

- FR3.1: The header, the footer and the page content shall share one maximum width and the same side padding, so their left edges line up at every screen width. Content pages and the homepage shall use `max-w-3xl` for text; the header and footer shall use the same outer container as the page.
- FR3.2: The homepage and content pages shall have one background colour for the whole page (the body colour), with no separate lighter card behind the text.
- FR3.3: The consent, guide, upload and report pages shall use a card width of `max-w-sm` below 640px and `max-w-md` from 640px up, and shall start at the top of the content area (no vertical centring).

### FR4. Responsive behaviour

- FR4.1: There shall be no sideways scrolling at any width from 320px up, on every page.
- FR4.2: The header shall show the brand and the three menu items on one row from 640px up and shall wrap onto a second row without overflow below 640px.
- FR4.3: The footer links shall wrap onto several rows without overflow; each link shall keep a tap target of at least 44px in height below 640px.
- FR4.4: The homepage "How it works" steps shall show 1 column below 640px, 2 columns from 640px, and 4 columns from 1024px, with a gap of at most 12px (`gap-3`) between steps. The step icon shall be 48px below 640px and 64px from 640px up.
- FR4.5: The homepage heading shall scale: `text-2xl` below 640px and `text-3xl` from 640px up.

### FR5. Nothing else changes

- FR5.1: No text, link, route, test id or page behaviour shall change. The strings the existing tests look for (`btn-get-started`, `href="/consent"`, `id="how-it-works"`, `<StepIcon`, `<SiteHeader`, `<SiteFooter`, `export const metadata`, `<ContentPage`, `aria-hidden="true"`, `<svg`) shall remain.
- FR5.2: The `flex  flex-col` typo (two spaces) in `SiteFooter.tsx` shall be fixed as part of this change. [scope]

## Non-Functional Requirements

- NFR1 (Accessibility): Focus outlines, `nav` landmarks and text contrast shall stay as they are; no change shall lower contrast in light or dark mode.
- NFR2 (Theme): Light and dark colours shall keep following the existing zinc scheme.
- NFR3 (Build): `npm run build` shall pass with Cache Components on, with all routes still prerendered. `npx tsc --noEmit` shall report no errors in changed files.
- NFR4 (No regression): The existing 47 tests shall pass. No new dependency shall be added, and `package.json` shall not change.
- NFR5 (Verification): Pass or fail for FR1 to FR4 is by reading the class names against the limits above, because the project has no browser tooling. A person checks the look in a browser at 320px, 640px, 1024px and 1440px.

## Constraints

- Tailwind v4, Next.js 16.5.1 with Cache Components, React 19. Spacing changes use Tailwind utility classes only; no new CSS file and no change to the colour tokens in `app/globals.css`.
- `app/upload/page.tsx` and `app/report/page.tsx` also contain behaviour (camera, upload, analysis). Only their wrapper and spacing classes change.

## Assumptions

- A1: "this" means the whole site, so the change covers every page, not only the homepage. [assumption]
- A2: "too much whitespace and gap" means the vertical gaps and the side padding, plus the bands around the centred cards; the font sizes are not meant to change except the homepage heading scale in FR4.5. [assumption]
- A3: The limits in FR2 to FR4 are my choices for what "less whitespace" means, as the person gave no numbers. At the person's request ("Tighter spacing") they were reduced from the first draft (page padding 24 and 40px, section gaps 24 and 32px, side padding 16 and 24px, card spacing 24px, step gap 16px). They are class-level limits that are easy to adjust after the person sees the pages. [assumption]
- A4: The consent, guide, upload and report cards start at the top, as the content pages do, instead of sitting in the middle of the screen. [assumption]

## Out of Scope

- New pages, text changes, link changes, colour or font changes.
- The camera and upload behaviour.
- A mobile hamburger menu.
- The logo.

## Open Questions

- Do the person's spacing limits differ from the ones in A3 once they see the pages in a browser?

## Sources

- [desc] Initial description: "make this as responsive correct the spacing issue. currently its having too muchh whitespace and gap"
- [scope] Workflow-selected scope: express. Current layout and spacing classes as read by Reverse Engineering (`app/layout.tsx`, `app/page.tsx`, `app/_components/`, the route pages).

## Assumptions & Open Questions

Assumptions A1 to A4 and the open question are listed above. None blocks the next stage.
