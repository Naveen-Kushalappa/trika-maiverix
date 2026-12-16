# Developer Scan: recommendations-redesign

Focused scan, commit d58b719aa48fd1866a016178cd6f0c915e83714c plus the uncommitted two-line comment change in `app/report/page.tsx`. Read-only: no test, build or program of the project was run.

## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply**:
  - app/recommendations/
  - app/report/
  - app/_components/
  - app/globals.css
  - app/layout.tsx
  - lib/recommendations.ts
  - lib/mockRecommend.ts
  - lib/recommend.ts
  - lib/catalogue.ts
  - lib/site.ts
  - data/
  - scripts/validateCatalogue.ts
  - next.config.ts
  - `__tests__/recommendations.test.ts`
  - `__tests__/mockRecommend.test.ts`
  - `__tests__/layout.test.ts`
- **Skimmed only**:
  - SPEC.md, README.md, PLAN.md (relevant sections)
  - package.json
  - public/ (file names and sizes only)
  - app/upload/page.tsx, app/privacy/page.tsx, lib/faceCheck.ts (search hits only)
  - `__tests__/site.test.ts`, `__tests__/pages.test.ts` (assertion lines only)
- **Left out**: node_modules/ (only the bundled Next.js image guides were consulted), .next/, AI-DLC's own install and workspace

### Packages Found
- `dailyface`: single Next.js application, TypeScript, skin report and product recommendations

### Build System
- **Type**: npm, Next.js 16.5.1 with Turbopack
- **Config Files**: package.json, next.config.ts, tsconfig.json, eslint.config.mjs; Tailwind v4 is configured in app/globals.css
- **Build Dependencies**: none between packages (single package)

### APIs Discovered
- Internal function: `getRecommendations(analysis, budgetTier = 'all')` in `lib/mockRecommend.ts`, resolves to `{ products: [catalogue entry + why] }`. It stands in for `POST /api/recommend`, which does not exist.
- Pure rules: `candidates`, `score`, `pickByStep` in `lib/recommend.ts`. No page or route calls them.

### The recommendations page today

| Piece | Behaviour |
|---|---|
| `app/recommendations/page.tsx` | Client page. Reads `df_analysis` after mount; without it shows "No analysis found" and a link to `/consent` (also for one render before the read). Otherwise: h1 "Products for you", dermatologist banner, budget selector, then loading text, error with "Try again", or one section per step. Ignores answers that arrive after the choice changed. |
| `BudgetSelector` | Fieldset of four radio labels (All, Budget, Mid, Premium with price band) in a two-column grid; the inputs are `sr-only`, the label shows the focus ring. Selected look is `bg-brand`. |
| `ProductCard` | Text only: name, brand, price, optional price-band pill, key-ingredient chips, `why`. No image area. |
| `lib/recommendations.ts` | View logic: `BUDGET_OPTIONS`, `DEFAULT_BUDGET`, `MAX_PRODUCTS` 6, `STEP_LABELS`, `EMPTY_STEP_NOTE`, `formatPrice` (en-IN), `buildStepSections` (always four sections, six products at most), `outOfTierLabel`, `needsDermatologistBanner`. |
| `lib/mockRecommend.ts` | Fixed picks per choice, ten distinct products: c003, c006, c008, t001, t004, m001, m002, m008, s001, s004. The analysis is not used. |

Layout: both states use `CARD_MAIN_CLASS`; the content sits in `CARD_CLASS` (`max-w-sm`, `sm:max-w-md`), so the page is one narrow column at every screen width.

`data-testid` values in use: `no-analysis`, `start-over-link`, `dermatologist-banner`, `budget-selector`, `budget-option-<value>`, `recommendations-loading`, `recommendations-error`, `retry-button`, `step-<step>`, `product-card-<id>`, `product-band-<id>`. No automated test reads them.

### Product data and images

- Every one of the 44 catalogue entries has exactly: `id`, `name`, `brand`, `step`, `price_inr`, `tier`, `skin_types`, `key_ingredients`, `all_ingredients`, `targets`, `fragrance_free`.
- `image_url?: string` is already an optional field of `CatalogueProduct` (`lib/catalogue.ts:39`) and of the SPEC §9 example (`SPEC.md:178`). No entry fills it in.
- There is no product link, source or retailer field. `data/` contains no URL at all, so there are no source domains. `CATALOGUE_NOTES.md` names only the brands.
- `scripts/validateCatalogue.ts` accepts `image_url` when it is a string (line 90) and does not check that it is non-empty, a valid URL or an existing file. It ignores unknown keys, so a new field would pass unchecked.
- `next/image` is used in `SiteHeader` (`/logo-navbar.png`) and `FaceScanIllustration` (`/hero-face-sample.webp`), both local files in `public/`. The upload preview uses a plain `<img>`.
- `next.config.ts` has no `images` setting. Local `public/` files work as they are; `next/image` rejects any remote host until it is listed in `images.remotePatterns` (bundled Next.js guide).
- `public/` holds no product picture.

### Brand tokens against the page

`app/globals.css` (official brand guide, commit d3ade41): brand teal `#1f4e46`, accent amber `#d97706`, sage, `muted`, `surface`, `surface-border`, with dark values. Tokens flip by themselves in dark mode.

| Place | Old classes still used | Token used elsewhere |
|---|---|---|
| Page helper text, step headings | `text-zinc-500`, `text-zinc-400` | `text-muted` |
| Dermatologist banner | `bg-red-50`, `border-red-200`, `text-red-700` and dark pairs | `bg-accent-soft`, `border-accent/40`, `text-accent` (report page) |
| Error text | `text-red-700` | no token |
| Budget options, focus ring | `border-zinc-200`, `text-zinc-700`, `outline-zinc-900` | `border-surface-border`, `outline-brand` |
| Product card, chips | `border-zinc-100`, `bg-zinc-100`, `text-zinc-600`, `text-zinc-700` | `bg-surface`, `border-surface-border`, `bg-brand-soft text-brand` |

`README.md:58` and the project rules still call black the standard brand colour. The code has been teal since d3ade41.

### SPEC sections that matter
- US-6 (`SPEC.md:86-93`): tiers and default all (AC1), 3 to 6 products by step (AC2), catalogue only (AC3), avoid list (AC4), card fields name, brand, price, key ingredients, why (AC5), sunscreen always (AC6). **AC5 does not mention an image.**
- §3 puts real e-commerce links out of scope. §9 marks `image_url` optional. §11 returns the catalogue item plus `why`, so an `image_url` would travel with it.
- §15 already logs C3 and C4 (line 284). The end of SPEC.md repeats empty §15 rows and a second §16 (line 298).

### Frameworks & Libraries
- Next.js 16.5.1, React 19.3.1, Tailwind CSS 4.3.3, TypeScript ^5

### Test Coverage
- **Test Directories**: `__tests__/` (12 files)
- **Test Frameworks**: `node:test`
- **Coverage Config**: absent
- `recommendations.test.ts` (8 tests): option values, labels and bands; default `all`; section order and labels; six-product cap; empty steps and exact note text; out-of-tier labels; price format; banner rule.
- `mockRecommend.test.ts` (6 tests): each product deep-equals its catalogue entry apart from `why`; 3 to 6 products; one sunscreen; budget and mid stay in tier; premium has no treatment and a mid sunscreen; `why` names only the product's key ingredients.
- `layout.test.ts` (11 tests): tokens of the shared layout classes (`CARD_CLASS` must keep `max-w-sm`, `sm:max-w-md`, `space-y-4`) and their use on consent, guide, upload, report, home and content pages. The recommendations page is **not** in its lists.
- No test renders the page or reads the source of `ProductCard` or `BudgetSelector`.

### Code Quality Indicators
- **Linting**: ESLint 10, eslint.config.mjs
- **CI/CD**: none
- **Documentation**: good README and SPEC, with the stale brand colour noted above

### Technical Debt Signals
- `app/report/page.tsx:84` shows the dermatologist banner only for `referral_flag`, not for a `severe` concern. SPEC US-5 AC4 and the project rules require both. `needsDermatologistBanner` already implements the rule.
- `JSON.parse` of `df_analysis` is unguarded on the report and recommendations pages; a malformed value breaks the page.
- `lib/mockRecommend.ts` imports the whole catalogue, so it ships in the browser bundle.
- `PickedProduct.outside_budget` (`lib/recommend.ts`) and `outOfTierLabel` (`lib/recommendations.ts`) express the same fact separately.
- Report page "Skin analysis" block uses zinc, red, yellow, gray and purple classes.
- `FaceScanIllustration` uses hex colours and one static inline `style`.
- `priority` on `next/image` is listed as deprecated in the bundled Next 16 guide; two components use it.

## Handoff Summary
- **Intent-relevant finding**: the optional `image_url` field already exists in the type, SPEC §9 and the validator (`lib/catalogue.ts:39`, `SPEC.md:178`, `scripts/validateCatalogue.ts:90`), but all 44 products leave it empty and the repo holds no product picture or source URL. The picture files or addresses have to come from outside the repo. The redesign itself touches `app/recommendations/page.tsx`, `ProductCard.tsx` and `BudgetSelector.tsx`, with no test on their markup.
- **Risks / follow-up**:
  - Decide where images come from and whether the team may use them; brand product photos are normally the brand's property.
  - Local files need no configuration. Remote images need `images.remotePatterns` and can break if the host changes.
  - A placeholder is needed for products without a picture.
  - Adding an image to the card goes beyond US-6 AC5, so SPEC.md needs the change the request asks for, plus a §15 line.
  - Widening the page must not change `CARD_CLASS`, which other pages share and `layout.test.ts` pins.
  - The request does not cover the report page banner gap; it needs its own decision.
