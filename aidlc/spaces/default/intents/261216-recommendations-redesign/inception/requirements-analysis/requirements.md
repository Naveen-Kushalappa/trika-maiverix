# Requirements: Recommendations Page Redesign (US-6)

## Sources

- [desc] Initial description: "redesign the recommendation page with better UI add images of that product if possible. update spec with the change if made"
- [scope] Workflow-selected scope: express
- [Q1] Drawn pictures of the product type now; a real photo replaces the drawing wherever the team adds one.
- [Q2] Wide rows: picture on the left, details on the right, one product per row, read as a routine from step 1 to step 4.
- [Q3] Teal and amber brand colours, and correct the README and the project rules, which still say black.
- SPEC.md section 6 (US-6), section 9 (catalogue, optional `image_url`), section 15 (AIDLC log).
- Earlier requirements: `261216-product-recommendations` (the page being redesigned).
- Code knowledge base: `aidlc/spaces/default/codekb/trika-maiverix/`.

## Intent analysis

The recommendations page works but is a narrow column of text-only cards in colours the rest of the app no longer uses. The user should be able to see at a glance what kind of product each step needs, compare the facts, and read the list as a routine. This work changes how the page looks and adds a picture to each product. It does not change which products are shown or how the page gets them.

## Functional requirements

### FR1 Product picture

- FR1.1 Every product shows a picture. With no photo set, it is a drawing of the product's step: a different drawing for cleanser, treatment, moisturiser and sunscreen. [Q1]
- FR1.2 When a product's `image_url` in the catalogue is a path inside the app (for example `/products/c003.webp`), the photo at that path is shown instead of the drawing. Adding a photo needs only the file and that one catalogue field, with no code change. [Q1, SPEC section 9]
- FR1.3 When `image_url` is empty, is an address on another website, or points to a photo that fails to load, the drawing is shown. The page never shows a broken image and never fails because of a picture. [Q1]
- FR1.4 Drawings carry no brand name, logo or copied packaging, and are hidden from screen readers because the product name is beside them. A real photo has the brand and product name as its text alternative. [Q1]

### FR2 Page layout

- FR2.1 From 640 px wide, each product is one row: picture on the left, details on the right. Below 640 px the row stays readable in a single column of products, with no sideways scrolling at 320 px. [Q2]
- FR2.2 Steps appear as a numbered routine, 1 Cleanser, 2 Treatment, 3 Moisturiser, 4 Sunscreen, in that order, and the numbers stay the same when a step is empty. [Q2, SPEC US-6 AC2]
- FR2.3 Each product shows its name, brand, price, key ingredients and the "why this suits you" text, with the "why" text under its own label. [SPEC US-6 AC5]
- FR2.4 The budget selector shows its four options in one line from 640 px and as two by two below it. [Q2]
- FR2.5 The page has a link back to the skin report. [desc]

### FR3 Colours

- FR3.1 The page, the budget selector and the product cards use only the named brand colours in `app/globals.css` (teal brand, amber accent, muted, surface and so on), in light and dark mode, with no grey `zinc` or `red` classes left. [Q3]
- FR3.2 `README.md` and `aidlc/spaces/default/memory/project.md` say the brand colour is teal with an amber accent, and no longer say it is black. [Q3]

### FR4 Behaviour that must not change

- FR4.1 These keep working as they do today: the four budget choices with "All" as default, at most 6 products, the "No product in this budget" note, the price-band label on a product from another tier, the loading, error with "Try again", and "No analysis found" states, the dermatologist banner for `referral_flag` or a `severe` concern, and the disclaimer in the footer. [desc, project rules]

### FR5 Spec update

- FR5.1 SPEC.md US-6 AC5 says each product also shows a picture, section 9 says what `image_url` may hold and what happens without it, and section 15 has one new line for this change. [desc]

## Non-functional requirements

- NFR1 Accessibility: text meets WCAG AA contrast (4.5:1) in light and dark mode; the budget selector still works with the keyboard, shows its focus outline, and each option is at least 44 px tall.
- NFR2 Privacy: the page loads pictures only from the app itself, so no other website learns that someone opened it.
- NFR3 Tests: the rule that decides photo or drawing (FR1.2, FR1.3), the step numbers (FR2.2) and the colour rule (FR3.1) each have a `node:test` test; the existing 119 tests stay green, and lint and build pass. The suite runs with `node scripts/run-tests.mjs`, because `npm test` fails on Node 26.

## Constraints

- No change to the SPEC.md section 8 analysis contract, the product-picking rules, or the mock's choice of products.
- Tailwind classes only, no inline `style`, no new dependency. Read the Next.js 16 guide in `node_modules/next/dist/docs/` before writing page code.
- The shared classes in `lib/site.ts` are used by other pages and pinned by tests, so this page's wider layout must not change them for those pages.
- No brand photo is downloaded or added in this work.

## Assumptions

- Whoever adds a real photo later confirms the team may use it. Reason: the photos belong to the brands (Q1).
- The numbered steps show reading order, not a morning or evening routine, which is US-7 and not started.

## Out of scope

- Real product photos, shopping links (SPEC section 3), the `/api/recommend` route (B4) and the AI-written "why" text.
- Restyling other pages.
- The report page's dermatologist banner, which ignores `severe` concerns today (`app/report/page.tsx:84`). It breaks SPEC US-5 AC4 and should be fixed separately.

## Open questions

- None.
