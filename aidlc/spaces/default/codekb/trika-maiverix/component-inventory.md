# Component Inventory — trika-maiverix (Daily Face)

## RecommendationsPage

**File**: `app/recommendations/page.tsx`
**Type**: React client component (`'use client'`)
**Responsibility**: SPEC US-6 page (PLAN C3, C4). Reads `df_analysis`, keeps the budget choice, requests products, and renders the banner, selector and one section per routine step.

**State**: `analysis`, `choice` (`BudgetChoice`), `status` (`'loading' | 'ready' | 'error'`), `products`, `attempt` (retry counter).

**Key interactions**
- A change of choice or a retry starts a new request; a late answer to an older one is dropped.
- No analysis: text and link to `/consent`. This also shows for the first render, before the effect reads storage.
- A step with no product shows "No product in this budget".
- Old palette: zinc text and a red banner, unlike the report page's amber banner.
- It has no disclaimer of its own; the footer shows one on every page.

**Data call**: `getRecommendations(analysis, choice)` in an effect keyed on `[analysis, choice, attempt]`, imported from `@/lib/mockRecommend` together with the `RecommendAnalysis` type; `df_analysis` is read with an unguarded `JSON.parse`. No HTTP status handling exists: any rejection shows the error view. This is the single seam B4 replaces.

**Dependencies**: `BudgetSelector`, `ProductCard`, `lib/mockRecommend`, `lib/recommendations`, `lib/site` (`CARD_MAIN_CLASS`, `CARD_CLASS`), Next.js `Link`

---

## BudgetSelector

**File**: `app/_components/BudgetSelector.tsx`
**Type**: React client component
**Responsibility**: Accessible radio group over `BUDGET_OPTIONS` in a two-column grid; props `value`, `onChange`. Inputs are visually hidden, labels are at least 44px high and show the focus ring. Selected option uses `bg-brand`; the rest uses zinc classes.

**Dependencies**: `lib/recommendations`

---

## ProductCard

**File**: `app/_components/ProductCard.tsx`
**Type**: React component (no directive, no state)
**Responsibility**: Shows one product: name (h3), brand, price, price-band pill when the product is outside the chosen tier, key-ingredient chips (underscores become spaces), and `why`. Props `product`, `choice`. No image and no link; `product.image_url` is available in the type but unused. Zinc classes throughout.

**Dependencies**: `lib/recommendations`

---

## recommendationsView

**File**: `lib/recommendations.ts`
**Type**: Pure view-logic module
**Responsibility**: Labels, price bands, grouping by step, price format, out-of-tier label, and the dermatologist banner rule. API in `api-documentation.md`.

**Dependencies**: `lib/catalogue.ts`

---

## mockRecommend

**File**: `lib/mockRecommend.ts`
**Type**: Mock service module
**Exports**: `getRecommendations`, `RecommendAnalysis`, `RecommendResponse`. Imports the whole catalogue JSON (`with { type: 'json' }`), so the catalogue ships in the browser bundle while the page uses it. Tested by `__tests__/mockRecommend.test.ts` (6 tests).
**Responsibility**: Stands in for `POST /api/recommend`. Fixed picks: all c003 t004 t001 m002 s001; budget c003 t004 m001 s001; mid c006 t001 m002 s004; premium c008 m008 s004. Premium deliberately lacks a treatment and borrows a mid sunscreen to show both special cases, although the catalogue has a premium treatment (t015) and sunscreen (s006).

**Dependencies**: `data/catalogue.json`, types from `lib/catalogue.ts` and `lib/recommendations.ts`

---

## UploadPage

**File**: `app/upload/page.tsx`
**Type**: React client component (`'use client'`)
**Responsibility**: Orchestrates photo submission — camera or file selection, size validation, face detection, resize, API call, error handling, navigation to report. It is the real capture and upload boundary and so the primary consent enforcement point.

**State**: `status` (`'idle' | 'preview' | 'submitting' | 'error'`), `file`, `previewUrl`, `error`.

**Key interactions** (prior scan; line numbers may have moved)
- Camera path (`handleOpenCamera`, `getUserMedia`) and file path both end in `handleFile`.
- `handleSubmit`: face check → resize → POST /api/analyze → `sessionStorage['df_analysis']` → `router.push('/report')`. It now also writes `df_skin_analysis`.
- Wrapped in `ConsentGuard`; `requireConsent()` re-checks before camera, file chooser and submit; consent is cleared as the request goes out.
- Inline error panel with retry on any failure.

**Dependencies**: `lib/cameraCapture`, `lib/faceCheck` (lazy), `lib/resizeImage`, `lib/qualityMessages`, Next.js `useRouter`

---

## GuidePage

**File**: `app/upload/guide/page.tsx`
**Type**: React server component (no client logic)
**Responsibility**: Displays static photo tips (wrapped in `ConsentGuard`) and links to /upload on "I'm ready"; "Back" link goes to `/`; links to `/consent`. Carries the privacy sentence "Your photo is used only for analysis and is not stored after this session."

**Dependencies**: Next.js `Link`

---

## ReportPage

**File**: `app/report/page.tsx`
**Type**: React client component (`'use client'`)
**Responsibility**: Reads `df_analysis` and the optional `df_skin_analysis`; renders confidence, dermatologist banner, skin type, skin analysis block, summary, severity-badged concerns, sensitivity tags, disclaimer ("Daily Face gives cosmetic guidance, not a medical diagnosis."), the "See product recommendations" button (`recommendations-link`) and "Analyse another photo" (to `/consent`).

**Key interactions**
- The banner shows only for `referral_flag` (line 84), not for a `severe` concern.
- Most of the page uses brand tokens: cards `rounded-xl border-surface-border bg-surface shadow-sm`, labels `text-muted`, badges `bg-brand-soft text-brand` or `bg-accent-soft text-accent`. This is the closest model for a redesigned recommendations page. The skin analysis block still uses zinc, red, yellow, gray and purple classes.
- `Analysis`, `Concern` and `SkinAnalysis` types are local.

**Dependencies**: sessionStorage, Next.js `Link`, `lib/site` (`CARD_MAIN_CLASS`, `CARD_CLASS`)

---

## AnalyzeAPIRoute

**File**: `app/api/analyze/route.ts`
**Type**: Next.js Route Handler (server)
**Responsibility**: Stub returning the section 8 JSON (800 ms delay, `?fail=quality` variant). No validation, no consent check. Style precedent for B4: `export async function POST(req: NextRequest)`, `Response.json(data)`, no try/catch, no error envelope, no `runtime` or `dynamic` export, no test. The sibling `app/api/recommend/` does not exist yet.

**Dependencies**: Next.js `NextRequest`

---

## RootLayout

**File**: `app/layout.tsx`
**Type**: React server component
**Responsibility**: The only shared shell. `<html lang="en">` with font variables, `h-full antialiased`; `<body className="min-h-full flex flex-col">`. Fonts: `Plus_Jakarta_Sans` and `Geist_Mono` from `next/font/google` (CSS vars `--font-plus-jakarta-sans`, `--font-geist-mono`). Renders `<SiteHeader />`, `<div className="flex flex-1 flex-col">{children}</div>`, `<SiteFooter />`; metadata title APP_NAME and description APP_DESCRIPTION.

**Dependencies**: `next/font/google`, `globals.css`, SiteHeader, SiteFooter, `lib/site`

---

## LandingPage

**File**: `app/page.tsx`
**Type**: React server component
**Responsibility**: DailyFace homepage. Hero with `btn-get-started` to `/consent` and `FaceScanIllustration` (`hero-face`), then `HowItWorks`. Not read in full this run; `__tests__/site.test.ts` pins these parts in the page source.

**Dependencies**: `next/link`, `HowItWorks`, `FaceScanIllustration`, `lib/site`

---

## HowItWorks

**File**: `app/_components/HowItWorks.tsx`
**Type**: React server component
**Responsibility**: `section#how-it-works`: ordered list of step cards from `HOW_IT_WORKS_STEPS` with a `StepIcon` badge and an arrow to the next step. One column, four from `lg`. Card look: `rounded-xl border-surface-border bg-surface shadow-sm` with a small hover lift.

**Dependencies**: `lib/site`, `StepIcon`

---

## StepIcon

**File**: `app/_components/StepIcon.tsx`
**Type**: React server component
**Responsibility**: Inline SVG icon per step number (shield, book, camera, report), `text-brand`, `aria-hidden="true"`. Pinned by `__tests__/site.test.ts` and `layout.test.ts`.

**Dependencies**: none

---

## FaceScanIllustration

**File**: `app/_components/FaceScanIllustration.tsx`
**Type**: React server component
**Responsibility**: Homepage hero picture: `next/image` with `fill` and `sizes` on `/hero-face-sample.webp` (an AI-generated face) under a decorative SVG mesh and scan-line animation. Always dark; uses hex colours and one static inline `style`.

**Dependencies**: `next/image`, `public/hero-face-sample.webp`, keyframes in `app/globals.css`

---

## Loader

**File**: `app/_components/Loader.tsx`
**Type**: React component
**Responsibility**: Spinning ring as inline SVG in the current text colour; prop `size` (18). Not used by the recommendations page, which shows plain loading text.

**Dependencies**: none

---

## SiteHeader

**File**: `app/_components/SiteHeader.tsx`
**Type**: React server component
**Responsibility**: Sticky `header` with the logo (`next/image`, `/logo-navbar.png`, `header-brand` link to `/`) and `nav aria-label="Main"` mapping NAV_LINKS. A link with `button: true` gets the filled `bg-brand` look; the others an animated underline. Uses `CONTAINER_CLASS`.

**Dependencies**: `next/image`, `next/link`, `lib/site`

---

## SiteFooter

**File**: `app/_components/SiteFooter.tsx`
**Type**: React server component
**Responsibility**: `footer` with `nav aria-label="Footer"` mapping FOOTER_LINKS, `p[data-testid=footer-disclaimer]` with DISCLAIMER, and `<Suspense fallback={null}><Copyright/></Suspense>`. This is the disclaimer shown on the recommendations page.

**Dependencies**: `next/link`, `lib/site`, `Copyright`

---

## Copyright

**File**: `app/_components/Copyright.tsx`
**Type**: Async server component with `'use cache'` and `cacheLife('days')`
**Responsibility**: Renders `copyrightLine(new Date().getFullYear())` (`footer-copyright`). The cache directive is what allows the current-year read during prerender under `cacheComponents: true`; it is rendered inside Suspense by SiteFooter.

**Dependencies**: `next/cache`, `lib/site`

---

## siteConfig

**File**: `lib/site.ts`
**Type**: Plain constants module (no React/Next imports, loadable by node:test)
**Responsibility**: APP_NAME `DailyFace`, APP_DESCRIPTION, COPYRIGHT_OWNER, DISCLAIMER; layout classes `CONTAINER_CLASS`, `PAGE_MAIN_CLASS`, `CARD_MAIN_CLASS`, `CARD_CLASS`; `SiteLink {label, href, testId, button?}`, NAV_LINKS (3), FOOTER_LINKS (6), HOW_IT_WORKS_STEPS (4 `{title, text}`), `copyrightLine(year)`.

**Dependencies**: none

---

## ConsentPage

**File**: `app/consent/page.tsx`
**Type**: React client component
**Responsibility**: Pre-upload consent notice (`CONSENT_NOTICE` list), "I agree" checkbox, Continue button; clears earlier consent on mount, writes consent via `giveConsent(sessionStorage)` then `router.push('/upload/guide')`. `data-testid` on controls.

**Dependencies**: `lib/consent`, `next/navigation`

---

## ConsentGuard

**File**: `app/_components/ConsentGuard.tsx`
**Type**: React client component
**Responsibility**: Renders children only when `hasConsent(sessionStorage)`; otherwise `router.replace('/consent')`. Wraps `/upload` and `/upload/guide`.

**Dependencies**: `lib/consent`, `next/navigation`

---

## ContentPage

**File**: `app/_components/ContentPage.tsx`
**Type**: React server component
**Responsibility**: Shared shell for faq, about, terms, disclaimer, privacy: `PAGE_MAIN_CLASS`, one h1, intro, sections in a `max-w-3xl` column, optional children. Text still uses zinc classes. Pinned by `__tests__/pages.test.ts` (pages must use `<ContentPage`).

**Dependencies**: `lib/pages.ts` types, `lib/site`

---

## pagesContent

**File**: `lib/pages.ts`
**Type**: Plain data module
**Responsibility**: `PAGES: Record<PageKey, PageContent>` draft text for the five content pages. Tested by `__tests__/pages.test.ts`.

**Dependencies**: `lib/consent.ts` (`CONSENT_NOTICE`), `lib/site.ts`

---

## GlobalStyles

**File**: `app/globals.css`
**Type**: Stylesheet
**Responsibility**: `@import "tailwindcss"` (v4) and the official brand palette as `:root` values, with a second set under `prefers-color-scheme: dark`, mapped to class names in `@theme inline`.

| Token (class suffix) | Light | Dark |
|---|---|---|
| `background` / `foreground` | `#faf9f6` / `#111827` | `#11211d` / `#faf9f6` |
| `brand` / `brand-dark` | `#1f4e46` / `#163a33` (teal) | `#4fbfa6` / `#7ad6c0` |
| `brand-foreground` | `#ffffff` | `#0d1a17` |
| `brand-soft` | brand at 10% | light teal at 14% |
| `muted` | `#4b5563` | `#9aa7a3` |
| `sage` | `#86a397` | `#86a397` |
| `accent` / `accent-soft` | `#d97706` (amber) / 10% | `#f59e0b` / 16% |
| `surface` / `surface-border` | `#ffffff` / `#e5e7eb` | `#182822` / white at 8% |

Also: body font Plus Jakarta Sans, `::selection` colours, and two keyframes (`scan-line`, `scan-mesh`) for the hero. README.md and the project rules still say the brand colour is black.

**Dependencies**: none

---

## cameraCapture

**File**: `lib/cameraCapture.ts`
**Type**: Browser-only utility module
**Responsibility**: Camera capture helper for the upload page's camera path (added by the camera-capture-option work). Covered by `__tests__/cameraCapture.test.ts`.

**Dependencies**: browser media APIs

---

## faceCheck

**File**: `lib/faceCheck.ts`
**Type**: Browser-only utility module
**Responsibility**: Singleton MediaPipe `FaceDetector` wrapper. `checkFace(file)` returns `{ok: true}` for exactly one face, else `{ok: false, reason}`. No test (needs browser globals). Extended since the last deep scan with a FaceLandmarker model reference.

**Exports**: `checkFace`, `FaceCheckResult`
**Dependencies**: `@mediapipe/tasks-vision` (dynamic import); CDN WASM and models (`@latest`, unpinned)

---

## resizeImage

**File**: `lib/resizeImage.ts`
**Type**: Browser-only utility module
**Responsibility**: Scales an image so its longest edge is ≤ `maxPx` (default 1024), returns JPEG `Blob` at 0.92.

**Exports**: `resizeImage`, `calcScale`
**Dependencies**: `createImageBitmap`, `OffscreenCanvas`

---

## qualityMessages

**File**: `lib/qualityMessages.ts`
**Type**: Constants module (isomorphic)
**Responsibility**: Maps spec §8 reason codes to user-facing English strings; keeps copy in one place.

**Exports**: `QUALITY_MESSAGES`, `FACE_CHECK_MESSAGES`, `PhotoQualityReason`, `FaceCheckError`
**Dependencies**: none

---

## catalogue

**File**: `lib/catalogue.ts`
**Type**: Pure types and constants module
**Responsibility**: SPEC §9 catalogue contract: step, tier, skin-type and concern vocabularies (same as SPEC §8), `CatalogueProduct` with optional `image_url`, `tierForPrice`.

**Exports**: `PRODUCT_STEPS`, `PRICE_TIERS`, `SKIN_TYPES`, `CONCERN_TYPES`, `CatalogueProduct`, `Catalogue`, `tierForPrice`, union types
**Dependencies**: none

---

## catalogueData

**File**: `data/catalogue.json`
**Type**: Static data (44 products) with `scripts/validateCatalogue.ts` as its validator
**Responsibility**: Curated Indian-market catalogue. Per step: cleanser 10, treatment 19, moisturiser 8, sunscreen 7. Per tier: budget 22, mid 18, premium 4. Twelve brands. No `image_url` values, links or source addresses. Details in `api-documentation.md`.

**Dependencies**: `lib/catalogue.ts` (validator only)

---

## ingredientMap

**File**: `lib/ingredientMap.ts`
**Type**: Pure rules module (370 lines)
**Responsibility**: Canonical ingredient IDs, name-to-ID lookup, per-concern look-for and avoid tables and the `lookFor` and `avoid` functions. UNREVIEWED content.

**Exports**: `INGREDIENT_IDS`, `IngredientId`, `isIngredientId`, `toIngredientId`, `INGREDIENT_SYNONYMS`, `INGREDIENT_MAP_REVIEWED`, `INGREDIENT_MAP_SOURCES`, `LOOK_FOR`, `AVOID`, `SensitivityFlag`, `lookFor`, `avoid`
**Dependencies**: `lib/catalogue.ts`

---

## matching

**File**: `lib/recommend.ts`
**Type**: Pure rules module (B3)
**Responsibility**: `candidates`, `score`, `pickByStep` per SPEC §10 steps 3 to 5. Tolerates unknown concerns and severities, never changes its input. Not yet called by the page, which runs on `lib/mockRecommend.ts` until the route (B4) exists. Pure: imports only `./catalogue.ts` and `./ingredientMap.ts`. Exports `AnalysisInput`, `Severity`, `PickedProduct`, `candidates`, `score`, `pickByStep`. `candidates` also applies the `fragrance_free` flag and compares ingredients through `toIngredientId`; `pickByStep` may omit a step and adds `outside_budget`.

**Dependencies**: `lib/ingredientMap.ts`, `lib/catalogue.ts`

---

## explanationGuard

**File**: `lib/explanationGuard.ts`
**Type**: Pure rules module (B6)
**Responsibility**: `guardExplanation(product, explanation, catalogue)` returns `GuardResult { ok, unverifiedMentions }`; regex word-boundary match of every catalogue-wide ingredient term absent from this product's `all_ingredients`. Intended caller is `/api/recommend`; no caller yet. Tested by `__tests__/explanationGuard.test.ts`.

**Dependencies**: `lib/catalogue.ts` types

---

## consent

**File**: `lib/consent.ts`
**Type**: Pure rules module
**Responsibility**: Consent entry stored under `df_consent` with notice version; `hasConsent` fails closed on bad storage or JSON.

**Exports**: `CONSENT_KEY`, `NOTICE_VERSION`, `CONSENT_NOTICE`, `ConsentStorage`, `ConsentEntry`, `giveConsent`, `hasConsent`, `clearConsent`
**Dependencies**: none
