# Component Inventory — trika-maiverix (Daily Face)

## UploadPage

**File**: `app/upload/page.tsx`
**Type**: React client component (`'use client'`)
**Responsibility**: Orchestrates photo submission — camera or file selection, size validation, face detection, resize, API call, error handling, navigation to report. It is the real capture and upload boundary and so the primary consent enforcement point.

**State**: `status` (`'idle' | 'preview' | 'submitting' | 'error'`), `file`, `previewUrl`, `error`.

**Key interactions**
- Camera path (`handleOpenCamera`, line 55, `getUserMedia`) and file path both end in `handleFile` (line 36).
- `handleSubmit` (line 97): face check → resize → POST /api/analyze → `sessionStorage['df_analysis']` (line 134) → `router.push('/report')`.
- Wrapped in `ConsentGuard`; `requireConsent()` re-checks before camera, file chooser and submit; consent is cleared as the request goes out.
- Inline error panel with retry on any failure.

**Dependencies**: `lib/cameraCapture`, `lib/faceCheck` (lazy), `lib/resizeImage`, `lib/qualityMessages`, Next.js `useRouter`

---

## GuidePage

**File**: `app/upload/guide/page.tsx`
**Type**: React server component (no client logic)
**Responsibility**: Displays static photo tips (wrapped in `ConsentGuard`) and links to /upload on "I'm ready"; "Back" link goes to `/`; links to `/consent`. Lines 42-44 carry the privacy sentence "Your photo is used only for analysis and is not stored after this session." — an implicit privacy statement that overlaps US-1 AC1 and must be kept, reworded or removed once consent copy exists.

**Dependencies**: Next.js `Link`

---

## ReportPage

**File**: `app/report/page.tsx`
**Type**: React client component (`'use client'`)
**Responsibility**: Reads `df_analysis` from sessionStorage (line 27) and renders skin type, severity-badged concerns, sensitivity tags, summary, conditional dermatologist banner, disclaimer (lines 108-110). Its "Start over" and "Analyse another photo" links now go to `/consent`. Footer line: "Daily Face gives cosmetic guidance, not a medical diagnosis." (line 97, the only in-UI app name, spelled "Daily Face"). It is the only guarded page ("No analysis found").

**Dependencies**: sessionStorage, Next.js `Link`, `lib/site` (`CARD_MAIN_CLASS`, `CARD_CLASS`)

Update (2026-12-16): sessionStorage read is at line 25; `Analysis`/`Concern` types are local and loose (lines 6-15, no `photo_quality`); severity badges use red/orange/yellow `SEVERITY_COLOUR`; bottom has disclaimer then "Analyse another photo" link to `/consent`. This is where a recommendations link would go.

---

## AnalyzeAPIRoute

**File**: `app/api/analyze/route.ts`
**Type**: Next.js Route Handler (server)
**Responsibility**: Stub returning the section 8 JSON (800 ms delay, `?fail=quality` variant). No validation, no consent check.

**Dependencies**: Next.js `NextRequest`

---

## RootLayout

**File**: `app/layout.tsx`
**Type**: React server component
**Responsibility**: The only shared shell. `<html lang="en" className="{geistSans.variable} {geistMono.variable} h-full antialiased">` and `<body className="min-h-full flex flex-col">{children}</body>`, typed `LayoutProps<"/">`. Fonts: `Geist` and `Geist_Mono` from `next/font/google` (CSS vars `--font-geist-sans`, `--font-geist-mono`). Now renders `<SiteHeader />`, `<div className="flex flex-1 flex-col">{children}</div>`, `<SiteFooter />`; metadata title APP_NAME and description APP_DESCRIPTION (from lib/site.ts). No logo.

**Dependencies**: `next/font/google`, `globals.css`, SiteHeader, SiteFooter, `lib/site`

---

## LandingPage

**File**: `app/page.tsx`
**Type**: React server component
**Responsibility**: DailyFace homepage (replaced the boilerplate). Wrapper `div.flex.flex-1.flex-col.bg-zinc-50 dark:bg-black` with `main.max-w-3xl`. Hero section: h1 "Welcome to {APP_NAME}", APP_DESCRIPTION, `Link href="/consent"` `data-testid="btn-get-started"` (pill button). `section#how-it-works` (`scroll-mt-4`): h2 "How it works" and an `<ol className="list-decimal">` mapping HOW_IT_WORKS_STEPS (four plain strings: agree to photo use; follow the photo guide; upload or take a photo; read your skin report) to `<li>`. No images are used on the page and no `next/image` import.

**Dependencies**: `next/link`, `lib/site` (APP_DESCRIPTION, APP_NAME, HOW_IT_WORKS_STEPS)

---

## SiteHeader

**File**: `app/_components/SiteHeader.tsx`
**Type**: React server component
**Responsibility**: `header` with brand `Link href="/"` (`header-brand`, text APP_NAME; comment notes a logo can be added) and `nav aria-label="Main"` mapping NAV_LINKS to `Link`s with `data-testid={link.testId}`. The link whose label is `'Get started'` is styled as a filled pill, others as text links with hover underline; shared `focus-visible` outline classes; `dark:` variants.

**Dependencies**: `next/link`, `lib/site`

---

## SiteFooter

**File**: `app/_components/SiteFooter.tsx`
**Type**: React server component
**Responsibility**: `footer` with `nav aria-label="Footer"` mapping FOOTER_LINKS (Home, Get started), `p[data-testid=footer-disclaimer]` with DISCLAIMER, and `<Suspense fallback={null}><Copyright/></Suspense>`.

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
**Responsibility**: APP_NAME `DailyFace`, APP_DESCRIPTION, COPYRIGHT_OWNER, DISCLAIMER, `SiteLink {label, href, testId}`, NAV_LINKS (Home `/`, How it works `/#how-it-works`, Privacy `/consent`, Get started `/consent`), FOOTER_LINKS (Home `/`, Get started `/consent`), HOW_IT_WORKS_STEPS (`readonly string[]`, 4 items), `copyrightLine(year)`. Note: "Privacy" currently points at `/consent`, not a privacy page.

---

## ConsentPage

**File**: `app/consent/page.tsx`
**Type**: React client component
**Responsibility**: Pre-upload consent notice (`CONSENT_NOTICE` list), "I agree" checkbox, Continue button; clears earlier consent on mount, writes consent via `giveConsent(sessionStorage)` then `router.push('/upload/guide')`. Style: `main.flex.flex-1.items-center.justify-center.px-6.py-16` with `max-w-sm` column, zinc palette, `data-testid` on controls.

**Dependencies**: `lib/consent`, `next/navigation`

---

## ConsentGuard

**File**: `app/_components/ConsentGuard.tsx`
**Type**: React client component (the only shared component in `app/_components/`)
**Responsibility**: Renders children only when `hasConsent(sessionStorage)`; otherwise `router.replace('/consent')`. Wraps `/upload` and `/upload/guide`.

**Dependencies**: `lib/consent`, `next/navigation`

---

## GlobalStyles

**File**: `app/globals.css`
**Type**: Stylesheet
**Responsibility**: `@import "tailwindcss"` (v4); `:root` tokens `--background` (#ffffff / #0a0a0a dark) and `--foreground` (#171717 / #ededed dark) switched by `prefers-color-scheme`; `@theme inline` exposes `--color-background`, `--color-foreground`, `--font-sans`, `--font-mono`; brand tokens `--brand` (#18181b; #fafafa in dark), `--brand-foreground`, `--brand-soft` mapped to `bg-brand`, `text-brand-foreground`, `bg-brand-soft` (project rule: black brand, no other accent); `body` font is now `var(--font-geist-sans), Arial` (rescan 2026-12-16). No other custom CSS.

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
**Responsibility**: Singleton MediaPipe `FaceDetector` wrapper. `checkFace(file)` returns `{ok: true}` for exactly one face, else `{ok: false, reason}`. No test (needs browser globals).

**Exports**: `checkFace`, `FaceCheckResult`
**Dependencies**: `@mediapipe/tasks-vision` (dynamic import); CDN WASM and TFLite model (`@latest`, unpinned)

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
**Responsibility**: SPEC §9 catalogue contract: step, tier, skin-type and concern vocabularies (same as SPEC §8), `CatalogueProduct`, `tierForPrice`.

**Exports**: `PRODUCT_STEPS`, `PRICE_TIERS`, `SKIN_TYPES`, `CONCERN_TYPES`, `CatalogueProduct`, `Catalogue`, `tierForPrice`, union types
**Dependencies**: none

---

## ingredientMap

**File**: `lib/ingredientMap.ts`
**Type**: Pure rules module (370 lines)
**Responsibility**: Canonical ingredient IDs, name-to-ID lookup, per-concern look-for and avoid tables and the `lookFor` and `avoid` functions. UNREVIEWED content.

**Exports**: `INGREDIENT_IDS`, `IngredientId`, `isIngredientId`, `toIngredientId`, `INGREDIENT_SYNONYMS`, `INGREDIENT_MAP_REVIEWED`, `INGREDIENT_MAP_SOURCES`, `LOOK_FOR`, `AVOID`, `SensitivityFlag`, `lookFor`, `avoid`
**Dependencies**: `lib/catalogue.ts`

---

## consent

**File**: `lib/consent.ts`
**Type**: Pure rules module
**Responsibility**: Consent entry stored under `df_consent` with notice version; `hasConsent` fails closed on bad storage or JSON.

**Exports**: `CONSENT_KEY`, `NOTICE_VERSION`, `CONSENT_NOTICE`, `ConsentStorage`, `ConsentEntry`, `giveConsent`, `hasConsent`, `clearConsent`
**Dependencies**: none

---

## catalogueData

**File**: `data/catalogue.json`
**Type**: Static data (44 products) with `scripts/validateCatalogue.ts` as its validator
**Responsibility**: Curated Indian-market catalogue consumed by the matching rules. Per step: cleanser 10, treatment 19, moisturiser 8, sunscreen 7. Per tier: budget 22, mid 18, premium 4.

**Dependencies**: `lib/catalogue.ts` (validator only)

---

## matching (B3)

**File**: `lib/recommend.ts`
**Type**: Pure rules module
**Responsibility**: `candidates`, `score`, `pickByStep` per SPEC §10 steps 3 to 5. Not yet called by the page, which runs on `lib/mockRecommend.ts` until the route (B4) exists.

**Dependencies**: `lib/ingredientMap.ts`, `lib/catalogue.ts`

---

## explanationGuard
- File: `lib/explanationGuard.ts`. Pure `guardExplanation(product, explanation, catalogue)` (B6). Depends on `lib/catalogue.ts` types. Tested by `__tests__/explanationGuard.test.ts`.

## RecommendationsPage
- File: `app/recommendations/page.tsx` (PLAN C3, client page) with `BudgetSelector` and `ProductCard`: tier selector all/budget/mid/premium, cards grouped by step, loading and error states, reads `df_analysis`. Linked from the report page (C4). Data comes from the mock `lib/mockRecommend.ts`; view logic is in `lib/recommendations.ts`.

## ContentPage
- File: `app/_components/ContentPage.tsx` (server). Shared shell for faq, about, terms, disclaimer, privacy.
- Spacing: outer `div.flex.flex-1.flex-col.bg-zinc-50.dark:bg-black.font-sans`; `main[data-testid]` `mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 bg-white px-6 py-12 sm:px-16 dark:bg-black`; header `gap-3`; sections `gap-2`; paragraphs `leading-7 break-words`.
- Depends on: `lib/pages.ts` types. Pinned by `__tests__/pages.test.ts` (pages must use `<ContentPage`).

## StepIcon
- File: `app/_components/StepIcon.tsx`. Inline SVG numbered circle, fixed `width/height 64` plus `h-16 w-16`, `aria-hidden="true"`. Used by home steps. Pinned by `__tests__/site.test.ts` (`<svg`, `aria-hidden="true"`).

## pagesContent
- File: `lib/pages.ts`. `PAGES: Record<PageKey, PageContent>` draft text for the five content pages; imports `CONSENT_NOTICE` and `site.ts`. Pure data, tested by `__tests__/pages.test.ts`.

### Spacing classes of existing components (responsive-spacing scan)
- RootLayout: body `min-h-full flex flex-col`; content div `flex flex-1 flex-col`.
- SiteHeader: inner `mx-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3`; nav `gap-x-4 gap-y-2`; button link `px-4 py-2`. No `max-w-`, no breakpoints.
- SiteFooter: inner `mx-auto flex  flex-col gap-3 px-4 py-6` (double-space typo); nav `gap-x-4 gap-y-2`. No `max-w-`, no breakpoints.
- LandingPage (`app/page.tsx`): outer `flex flex-1 flex-col bg-zinc-50`; main `mx-auto flex w-full flex-1 flex-col gap-12 bg-white px-6 py-16 sm:px-16` (no `max-w-`); hero `gap-6 items-start`, p `max-w-md`; steps section `gap-4`; `ol grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4`.
- ConsentPage, GuidePage, UploadPage: `main.flex.flex-1.flex-col.items-center.justify-center.px-6.py-16` + `div.w-full.max-w-sm.space-y-6` (guide `space-y-8`). UploadPage previews `aspect-square`, button rows `flex gap-3`.
- ReportPage: loaded `main.flex-1.items-center.px-6.py-12` + `max-w-sm space-y-6`; empty state `justify-center py-16`.
- GlobalStyles: body `background/color` tokens and `font-family: Arial`; no spacing rules.
