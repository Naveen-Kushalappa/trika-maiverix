# Requirements: Product Recommendations with Budget Selector (US-6)

## Sources

- [desc] Initial description: "Build product recommendations with budget selector refer US-6"
- [scope] Workflow-selected scope: express
- [Q1] Build the page only (PLAN tasks C3 and C4), against a mock `/api/recommend` response. Not the picking rules or the real route.
- [Q2] When a tier has no product for a step, show "No product in this budget". For sunscreen only, fall back to the nearest tier and label it with its real price band.
- SPEC.md section 6 (US-6 AC1 to AC6), section 8 (analysis contract), section 9 (catalogue), section 11 (API shape), section 12 (non-functional); PLAN.md tasks C3, C4.
- Code knowledge base: `aidlc/spaces/default/codekb/trika-maiverix/` (catalogue types in `lib/catalogue.ts`, report page `app/report/page.tsx`, layout constants `lib/site.ts`).

## Intent analysis

The user has a skin report and wants to see products that suit them at a price they can afford. This work adds a `/recommendations` page where they pick a budget tier and see products grouped by routine step, each with the facts they need to decide. It is built against a mock of the recommendation response, so the page can ship while the product-picking rules (B3) and the real route (B4) are built by someone else. Swapping the mock for the real route must change one function only.

## Functional requirements

### FR1 Budget selector

- FR1.1 The page offers four options: All, Budget (under ₹500), Mid (₹500–1,500), Premium (above ₹1,500). [SPEC US-6 AC1]
- FR1.2 "All" is selected when the page opens, and it shows every tier. [SPEC US-6 AC1]
- FR1.3 Choosing an option replaces the list with the response for that tier, without leaving the page; the chosen option is visibly marked as selected.

### FR2 Product list by step

- FR2.1 Products are grouped under the headings Cleanser, Treatment, Moisturiser and Sunscreen, in that order. [SPEC US-6 AC2]
- FR2.2 The page shows at most 6 products in total. The mock response returns 3 to 6 products for every option. [SPEC US-6 AC2]

### FR3 Product card

- FR3.1 Each product shows its name, brand, price in rupees (for example ₹349), its key ingredients and a one- to two-sentence "why this suits you" text taken from the response. [SPEC US-6 AC5]

### FR4 Empty steps and sunscreen

- FR4.1 A step with no product in the chosen tier shows the note "No product in this budget" under its heading. [Q2]
- FR4.2 Sunscreen is always shown. When the chosen tier has no sunscreen, the response carries one from the nearest tier (a tie goes to the lower-priced tier) and the page shows it. [SPEC US-6 AC6, Q2]
- FR4.3 Any product from a tier other than the chosen one is labelled with its real price band, for example "Mid range (₹500–1,500)". [Q2]

### FR5 Data and navigation

- FR5.1 The page reads the skin analysis from `sessionStorage` key `df_analysis`, as the report page does. When there is none, it shows "No analysis found." with a "Start over" link to `/consent`. [PLAN C4]
- FR5.2 The report page has a link "See product recommendations" to `/recommendations`. [PLAN C4]
- FR5.3 One function, `getRecommendations(analysis, budgetTier?)`, returns `{ products: [{ ...catalogueItem, why }] }` in the SPEC section 11 shape. It is backed by a mock now; replacing the mock with a `POST /api/recommend` call changes only that function. Every product in the mock exists in `data/catalogue.json` unchanged. [SPEC US-6 AC3, section 11]
- FR5.4 While the response is pending the page shows "Finding products for you…"; when it fails the page shows an error message and a "Try again" button. [PLAN C3]

### FR6 Safety

- FR6.1 When `referral_flag` is true or any concern has severity `severe`, the page shows the dermatologist banner above the products. The medical disclaimer stays visible on this page through the existing site footer. [project rule]

## Non-functional requirements

- NFR1 Mobile first: the page works at 320 px width with no sideways scrolling, and uses `CARD_MAIN_CLASS` and `CARD_CLASS` from `lib/site.ts` so its spacing matches the other pages.
- NFR2 Styling uses Tailwind classes only, the brand colour (`bg-brand`, `text-brand-foreground`) for the selected option, `dark:` variants, and no inline `style`.
- NFR3 Accessibility: the selector is a labelled group of radio buttons that works with the keyboard, with a visible focus outline and each option at least 44 px tall.
- NFR4 Privacy and secrets: the page uses no photo, no API key and no analytics; the analysis stays in `sessionStorage` and is not sent anywhere except the mock function.
- NFR5 Tests: the pure logic (tier labels and bands, grouping by step, empty-step list, out-of-tier label, 6-product cap, nearest-tier choice, mock products exist in the catalogue) has a `node:test` file in `__tests__/`; the existing 56 tests stay green; lint and build pass. `npm test` itself fails on Node 26 because of the flag in `package.json`, so the suite is run with `node scripts/run-tests.mjs`.
- NFR6 Speed: with the mock, the page shows products within 5 seconds of opening (SPEC section 12).

## Constraints

- Do not change the SPEC.md section 8 analysis contract, `data/catalogue.json` or `lib/catalogue.ts`.
- Add no new dependency. Read the Next.js 16 guide in `node_modules/next/dist/docs/` before writing page code.
- Implement only the US-6 criteria the page owns; US-7 is not started.
- `lib/` modules stay pure TypeScript: no React or Next.js imports, named exports only.

## Assumptions

- The mock response is built from real catalogue products with fixed "why" sentences, so a demo works before B3 and B4 exist. Reason: the user chose page only (Q1).
- The analysis type stays local to the page files, because the shared contract module (PLAN A1) does not exist yet.
- The route is `/recommendations`, as PLAN C3 names it.
- Prices are shown as stored in the catalogue; the catalogue note says they are approximate.

## Out of scope

- Choosing products from the catalogue (B3), the `/api/recommend` route (B4) and the AI-written "why" text.
- The avoid-ingredient filter (US-6 AC4); it belongs to the picking rules, so this work does not verify it.
- The shared analysis schema (A1), the AM/PM routine (US-7) and product images.

## Open questions

- Premium has only 4 catalogue products, so a Premium choice can leave steps empty; the real rules (B3) must follow the same fallback as FR4.2.
- The ingredient map is marked unreviewed, so key ingredients shown may need a content review.
- The report page says "Daily Face" and the footer disclaimer says "DailyFace"; not changed here.
