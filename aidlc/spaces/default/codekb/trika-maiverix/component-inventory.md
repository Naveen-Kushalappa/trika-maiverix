# Component Inventory — trika-maiverix (Daily Face)

## AnalyzeAPIRoute

> Stale since PR #13 (the stub was replaced; not re-read at b1238a8). The UploadPage, ReportPage, llmProviderLayer, readLimited and qualityMessages entries also predate PR #13 and PR #14.

**File**: `app/api/analyze/route.ts` (34 lines)
**Type**: Next.js Route Handler (server)
**Responsibility**: Stub returning the section 8 JSON plus `summary` (800 ms delay, `?fail=quality` variant for a `too_dark` failure). No validation, no consent check, no body read. Style: `export async function POST(req: NextRequest)`, `Response.json(data)`, no try/catch, no error envelope, no `runtime` or `dynamic` export, no test. Header comment: "replace with real vision AI call when provider is confirmed (spec open decision #2)". Target of intent 261217-real-analyze-endpoint (PLAN A3, A4).

**Dependencies**: Next.js `NextRequest`

---

## RecommendAPIRoute

**File**: `app/api/recommend/route.ts` (23 lines)
**Type**: Next.js Route Handler (server)
**Responsibility**: Thin wrapper for `POST /api/recommend`. Creates the service dependencies once per process (`createRecommendDeps({ catalogue })`) so the cache and daily cap persist, records `startedAt`, sets a 4.5 s abort timer (`DEADLINE_MS`), reads the body with `readLimited`, calls `handleRecommend`, returns `Response.json(result.body, { status })`, clears the timer in `finally`. The model for the analyze route's shape.

**Dependencies**: `data/catalogue.json`, `lib/catalogue.ts` (type), `lib/readLimited.ts`, `lib/recommendService.ts`

---

## recommendService

**File**: `lib/recommendService.ts` (289 lines)
**Type**: Service module (server), no Next.js imports
**Responsibility**: The whole recommend flow with injected `RecommendDeps` (providers, catalogue, cache, budget, `maxOutputTokens`, `now`, `setTimer`, `log`): parse and clean the body, pick products with B3, serve a cache hit, honour the kill switch and no-key case, try each enabled provider in order (Gemini max 2500 ms, Groq max 1500 ms and only with 500 ms left, one deadline of 4500 ms), validate the answer with `readWhyAnswer`, cache only complete answers, fill gaps with template sentences, log one summary line and one line per failed attempt. `callProvider` pairs each call with its own `AbortController` and an injected timer. Any exception becomes `500 internal_error` with a fixed message. Log lines are closed unions (`LogSource`, `SummaryOutcome`, `AttemptOutcome`) with `ms` and no user data. Tested by `__tests__/recommendService.test.ts` (about 30 cases) with fakes from `__tests__/recommendFakes.ts`.

**Dependencies**: `lib/recommend.ts`, `lib/recommendInput.ts`, `lib/recommendWhy.ts`, `lib/catalogue.ts`, `lib/llm/*`, `lib/readLimited.ts` (type)

---

## recommendInput

**File**: `lib/recommendInput.ts` (141 lines)
**Type**: Pure validator (server-only by the static test list)
**Responsibility**: `parseRecommendBody`/`cleanRecommendBody` validate the recommend body and return only the fields allowed to leave the server. Holds `ZONE_CODES` (the exact SPEC §8 zone list), `CleanSensitivityFlag`, `CleanConcern`, `CleanAnalysis`. Requires a valid `skin_type`; drops unknown concern types, severities, zones and flags; sorts for a stable cache key; caps concerns (9), zones (7) and summary text (500 characters). Lenient by design; not a strict §8 validator and it ignores `photo_quality`, `confidence` and `referral_flag`.

**Dependencies**: `lib/catalogue.ts`, `lib/recommend.ts` (type)

---

## llmProviderLayer

**Files**: `lib/llm/types.ts`, `config.ts`, `budget.ts`, `cache.ts`, `gemini.ts`, `groq.ts`
**Type**: Server-only provider layer (B4)
**Responsibility**: `types.ts` the `LlmProvider` interface, `ProviderRequest` (text only), the six fixed error kinds; `config.ts` the only reader of the environment (`readLlmConfig`); `budget.ts` the in-memory daily cap per UTC day and kill switch; `cache.ts` the HMAC-keyed 10-minute, 100-entry sentence cache (recommend-specific); `gemini.ts` and `groq.ts` the adapters on plain `fetch`, key in a header, never throw, only fixed error kinds returned, temperature fixed at 0.2. Tested by `llmProviders.test.ts` (exact request bodies, failure mapping, no key leakage) and `llmConfigBudgetCache.test.ts`.
**Gaps for a vision call**: no image field, no temperature field, recommend-sized time limits live in `recommendService.ts` rather than in the layer.

**Dependencies**: `node:crypto` (cache only); no other imports between files except `./types.ts`

---

## readLimited

**File**: `lib/readLimited.ts` (64 lines)
**Type**: Server utility
**Responsibility**: Reads a request body as UTF-8 text up to `maxBytes` (default `MAX_BODY_BYTES` 32768), counting bytes actually read, ignoring `Content-Length`, stopping at the limit, ending on an abort signal. Returns `{ ok: true, text }` or `{ ok: false, error: 'too_large' | 'aborted' }`. Text only: not suitable for a binary photo as it is.

**Dependencies**: none

---

## RecommendationsPage

**File**: `app/recommendations/page.tsx`
**Type**: React client component (`'use client'`)
**Responsibility**: SPEC US-6 page (PLAN C3, C4). Reads `df_analysis`, keeps the budget choice, requests products, and renders the banner, selector and one section per routine step.

**State**: `analysis`, `choice` (`BudgetChoice`), `status` (`'loading' | 'ready' | 'error' | 'invalid_analysis'`), `products`, `attempt` (retry counter).

**Key interactions** (re-read this run, commit 16c84e5)
- A change of choice or a retry starts a new request; a late answer to an older one is dropped (`current` flag in the effect).
- No analysis: text and link to `/consent`. This also shows for the first render, before the effect reads storage.
- A step with no product shows `EMPTY_STEP_NOTE`.
- An `invalid_analysis` error (HTTP 400 code `invalid_analysis`) shows "We could not use this skin analysis. Please retake your photo to get products." with a "Retake photo" link to `/upload`.
- It has no disclaimer of its own; the footer shows one on every page.
- Renders `ProductCard` per product; `ProductCard` renders `ProductImage`, which currently shows the generic SVG for all products with external `image_url` values.

**Data call**: `getRecommendations(analysis, choice)` from `@/lib/recommendClient`, which posts to the real route; `df_analysis` read with an unguarded `JSON.parse` (`:31`).

**Dependencies**: `BudgetSelector`, `ProductCard`, `lib/recommendClient`, `lib/recommendations`, `lib/site` (`CARD_MAIN_CLASS`), Next.js `Link`

---

## ProductCard

**File**: `app/_components/ProductCard.tsx` (63 lines)
**Type**: React component (no directive; runs in the client because its parent does)
**Responsibility**: Shows one product in a two-column card. Left column: `ProductImage` (88 px wide on mobile, 176 px on sm, 208 px on md). Right column top: name, brand, price. Right column bottom: out-of-tier badge, key-ingredient chips, "Why this suits you" with the AI sentence. Props `product` (`RecommendedProduct`), `choice` (`BudgetChoice`).

**Key detail**: imports and renders `ProductImage`, which calls `productImageSrc` from `lib/recommendations`. All absolute `https://` URLs currently return null, so the left column always shows the generic drawing.

**Dependencies**: `ProductImage`, `lib/recommendations` (`formatPrice`, `outOfTierLabel`)

---

## ProductImage

**File**: `app/_components/ProductImage.tsx` (112 lines)
**Type**: React client component (`'use client'`)
**Responsibility**: Shows a product's photo or a step-specific generic SVG drawing. Calls `productImageSrc(product)` to get the image source. If the source is a non-null string and is not the last failed src, renders `next/image` with `fill`, `sizes` and `onError`. Otherwise renders one of four inline SVG drawings (`DRAWINGS: Record<ProductStep, ReactNode>`) — a pump bottle (cleanser), dropper bottle (treatment), wide jar (moisturiser), or standing tube (sunscreen). All drawings use Tailwind brand classes.

**Current behaviour**: `productImageSrc` returns `null` for all absolute `https://` URLs in the catalogue, so the generic drawing always renders. This is the bug the `product-image-fix` intent addresses.

**State**: `failedSrc: string | null` — the src that last triggered `onError`, so the same URL is not retried for the same product within a render.

**Two-part fix required**:
1. `lib/recommendations.ts` `productImageSrc` — accept `https://` URLs.
2. `next.config.ts` — add `images.remotePatterns` for the external hosts.

**Dependencies**: `next/image`, `lib/catalogue.ts` (`ProductStep`), `lib/recommendations.ts` (`productImageSrc`, `RecommendedProduct`)

---

## recommendationsView

**File**: `lib/recommendations.ts`
**Type**: Pure view-logic module
**Responsibility**: Labels, price bands, grouping by step, price format, out-of-tier label, the dermatologist banner rule, and the `RecommendedProduct`/`RecommendAnalysis` types. **Contains `productImageSrc`**, the function with the in-app-path guard that is the root cause of the generic-images bug. API in `api-documentation.md`.

**Dependencies**: `lib/catalogue.ts`

---

## mockRecommend

**File**: `lib/mockRecommend.ts` — REMOVED (not in `git ls-files` at a80ea8f; B4 replaced it with `lib/recommendClient.ts`). `__tests__/mockRecommend.test.ts` is gone with it. Kept as a heading only so earlier references resolve.

---

## UploadPage

**File**: `app/upload/page.tsx` (384 lines)
**Type**: React client component (`'use client'`), wrapped in `ConsentGuard`
**Responsibility**: Orchestrates photo submission — camera or file selection, size validation, face detection, resize, API call, error handling, navigation to report. It is the real capture and upload boundary and so the primary consent enforcement point.

**State**: `status` (`'idle' | 'preview' | 'submitting' | 'error' | 'camera'`), `file`, `previewUrl`, `error`, `isCameraAvailable`; refs for the input, stream and video.

**Key interactions** (verified at real-analyze-endpoint scan, lines in `app/upload/page.tsx`)
- Camera path (`handleOpenCamera` `:110`, `captureFrame`) and file path both end in `handleFile` (`:90`), which checks consent, the 10 MB limit (`MAX_BYTES` `:16`; input `accept="image/jpeg,image/png"` `:338`), and sets the preview.
- `handleSubmit` (`:153`): `requireConsent` → `checkFace` (lazy; a failure shows `FACE_CHECK_MESSAGES[reason]`, a throw shows "Could not check the photo") → `analyzeSkinFromFile` (non-fatal; logs the result to the console at `:181`) → `resizeImage` ("Could not process the photo" on failure) → `clearConsent(sessionStorage)` (`:202`) → `fetch('/api/analyze', { method: 'POST', body: FormData{ front } })` (`:203`).
- Response: `!res.ok` throws into the single generic catch "Something went wrong. Check your connection and try again." (`:204`, `:221-224`); the error body is not parsed and no timeout or abort is set. On ok it stores `df_analysis` (`:206`) and `df_skin_analysis` if present (`:207-209`), then if `photo_quality?.usable` is falsy shows `QUALITY_MESSAGES[reason]` or "Your photo could not be used. Please try again with a clearer photo." and sets `status: 'error'` (`:210-219`); else `router.push('/report')`.
- Inline error panel (`:345-359`, `role="alert"`, amber tokens) with a "Try again" button that clears the error and returns to `preview` with the same file (`:353`); no retake guidance link and no photo reset.
- Because consent is cleared at `:202`, the next `handleSubmit` (and any file or camera action) calls `requireConsent`, which redirects to `/consent` (`:59`). A retry after any upload failure therefore leaves the page.
- Flushes photo state on soft navigation to `/upload` (`:77-88`); revokes object URLs (`:69-73`); no analytics or storage of the photo anywhere in the file.
- Test ids: `btn-choose-photo`, `btn-upload-photo`, `btn-open-camera`, `btn-capture`, `btn-cancel-camera`, `btn-submit`, `camera-viewfinder`.

**Dependencies**: `lib/cameraCapture`, `lib/faceCheck` (lazy), `lib/resizeImage`, `lib/qualityMessages`, `lib/consent`, `lib/site`, `ConsentGuard`, `Loader`, Next.js `useRouter`/`usePathname`

---

## GuidePage

**File**: `app/upload/guide/page.tsx`
**Type**: React server component (no client logic)
**Responsibility**: Displays static photo tips (wrapped in `ConsentGuard`) and links to /upload on "I'm ready"; "Back" link goes to `/`; links to `/consent`. Carries the privacy sentence "Your photo is used only for analysis and is not stored after this session."

**Dependencies**: Next.js `Link`

---

## ReportPage

**File**: `app/report/page.tsx` (228 lines)
**Type**: React client component (`'use client'`)
**Responsibility**: Reads `df_analysis` (`:49`) and the optional `df_skin_analysis` (`:56`) with unguarded `JSON.parse`; renders `confidence` (`:80`), the dermatologist banner, `skin_type`, the browser-side skin analysis block, `summary` (when non-null, `:163-168`), concerns with severity badges and zones, `sensitivity_flags` (hidden when the first is `'none'`), the disclaimer ("Daily Face gives cosmetic guidance, not a medical diagnosis."), "See product recommendations" (`recommendations-link`) and "Analyse another photo" (to `/consent`). It never reads `photo_quality`.

**Key interactions**
- The banner shows only for `referral_flag` (`:84`), not for a `severe` concern (SPEC US-5 AC4 and the project rule want both; `needsDermatologistBanner` in `lib/recommendations.ts` has the rule).
- An analysis with `skin_type: null` (a stored quality failure) would render an empty skin-type card and an empty concerns list; the page does not guard it.
- No face diagram or zone overlay: zones are shown as text.
- Most of the page uses brand tokens; the skin analysis block still uses zinc, red, yellow, gray and purple classes and the label "Swellness".
- Local types `Analysis` (`:9-16`, `skin_type: string`), `Concern` and `SkinAnalysis` (`:22-31`, duplicates `lib/faceCheck.ts`).

**Dependencies**: sessionStorage, Next.js `Link`, `lib/site` (`CARD_MAIN_CLASS`, `CARD_CLASS`)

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
**Responsibility**: DailyFace homepage. Hero with `btn-get-started` to `/consent` and `FaceScanIllustration` (`hero-face`), then `HowItWorks`. Not read in full; `__tests__/site.test.ts` pins these parts in the page source.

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
**Responsibility**: Spinning ring as inline SVG in the current text colour; prop `size` (18). Used by the upload page.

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
**Responsibility**: `footer` with `nav aria-label="Footer"` mapping FOOTER_LINKS, `p[data-testid=footer-disclaimer]` with DISCLAIMER, and `<Suspense fallback={null}><Copyright/></Suspense>`. This is the disclaimer shown on every page.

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
**Responsibility**: APP_NAME `DailyFace`, APP_DESCRIPTION, COPYRIGHT_OWNER (`DailyFace by Trika Technologies`, used by the footer copyright line and the About text), DISCLAIMER; layout classes `CONTAINER_CLASS`, `PAGE_MAIN_CLASS`, `CARD_MAIN_CLASS`, `CARD_CLASS`; `SiteLink {label, href, testId, button?}`, NAV_LINKS (3), FOOTER_LINKS (6), HOW_IT_WORKS_STEPS (4 `{title, text}`), `copyrightLine(year)`.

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
**Responsibility**: Shared shell for faq, about, terms, disclaimer, privacy: `PAGE_MAIN_CLASS`, one h1, intro, sections in a `max-w-3xl` column (h2 plus one `<p>` per body string), optional children after the sections. Props `page`, `testId`, `children?`. Uses brand tokens since PR #14, pinned by `__tests__/brand-colors.test.ts`. Cannot render a list or an inline link (see `architecture.md`, Content Pages). Pinned by `__tests__/pages.test.ts` (pages must use `<ContentPage`) and `layout.test.ts` (shell classes).

**Dependencies**: `lib/pages.ts` types, `lib/site`

---

## AboutPage

**File**: `app/about/page.tsx` (9 lines)
**Type**: React server component, route `/about`
**Responsibility**: Sets the browser title `About Us | DailyFace` and renders `ContentPage` with `PAGES.about` (test id `page-about`). Holds no page text and passes no children.

**Dependencies**: `ContentPage`, `lib/pages.ts`

---

## PrivacyPage

**File**: `app/privacy/page.tsx` (24 lines)
**Type**: React server component, route `/privacy`
**Responsibility**: Sets the title `Privacy | DailyFace`, renders `ContentPage` with `PAGES.privacy` (the consent notice lines), plus one child paragraph linking to `/consent` (`privacy-consent-link`). `pages.test.ts` pins that link and that the page stays a server component.

**Dependencies**: `ContentPage`, `lib/pages.ts`, `next/link`

---

## pagesContent

**File**: `lib/pages.ts` (141 lines)
**Type**: Plain data module
**Responsibility**: `PAGES: Record<PageKey, PageContent>` draft text for the five content pages. The About entry (`:59-76`) has an intro and two sections, "What DailyFace is" and "Who makes it"; the last one promises contact details later. Tested by `__tests__/pages.test.ts`, which also reads each route's source text (`readFileSync` of `app/<name>/page.tsx`, `assert.match` on metadata, `<ContentPage`, no `'use client'`).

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

Also: body font Plus Jakarta Sans, `::selection` colours, and two keyframes (`scan-line`, `scan-mesh`) for the hero (the upload page reuses `scan-line` for its analysing overlay). README.md still says the brand colour is black.

**Dependencies**: none

---

## cameraCapture

**File**: `lib/cameraCapture.ts`
**Type**: Browser-only utility module
**Responsibility**: Camera capture helper for the upload page's camera path (`isCameraSupported`, `openCamera`, `captureFrame`, `stopStream`). Covered by `__tests__/cameraCapture.test.ts`.

**Dependencies**: browser media APIs

---

## faceCheck

**File**: `lib/faceCheck.ts` (489 lines)
**Type**: Browser-only utility module
**Responsibility**: Two lazily created MediaPipe singletons. `checkFace(file)` (FaceDetector) returns `{ok: true}` for exactly one face, else `{ok: false, reason: 'no_face' | 'multiple_faces'}`. `analyzeSkinFromFile(file)` / `analyzeSkinFromLandmarks` / `detectFaceLandmarks` (FaceLandmarker, one face) sample pixels over zone landmark ranges and return a `SkinAnalysis` (`skin_type`, `skin_color`, `acne`, `pores`, `dark_spots`, `redness`, `swellness` each `{present, severity, zones}`, `confidence`) — not the SPEC §8 shape. Includes a beard heuristic. No test (needs browser globals). Only the report page consumes the result (through `df_skin_analysis`).

**Exports**: `checkFace`, `FaceCheckResult`, `SkinAnalysis`, `detectFaceLandmarks`, `analyzeSkinFromLandmarks`, `analyzeSkinFromFile`
**Dependencies**: `@mediapipe/tasks-vision` (dynamic import); CDN WASM and models (`@latest`, unpinned)

---

## resizeImage

**File**: `lib/resizeImage.ts` (14 lines)
**Type**: Browser-only utility module
**Responsibility**: Scales an image so its longest edge is ≤ `maxPx` (default 1024, never upscales), returns a JPEG `Blob` at quality 0.92 whatever the input type.

**Exports**: `resizeImage`, `calcScale`
**Dependencies**: `createImageBitmap`, `OffscreenCanvas`

---

## qualityMessages

**File**: `lib/qualityMessages.ts` (22 lines)
**Type**: Constants module (isomorphic)
**Responsibility**: Maps the five SPEC §8 non-null photo-quality reasons to user-facing English strings, and the two client-side face-check errors to strings; keeps copy in one place. Header comment: "PM/UX: edit these strings before the demo". No message for API error codes and none for a null reason.

**Exports**: `QUALITY_MESSAGES`, `FACE_CHECK_MESSAGES`, `PhotoQualityReason`, `FaceCheckError`
**Dependencies**: none

---

## catalogue

**File**: `lib/catalogue.ts`
**Type**: Pure types and constants module
**Responsibility**: SPEC §9 catalogue contract: step, tier, skin-type and concern vocabularies (same as SPEC §8), `CatalogueProduct` with optional `image_url`, optional `time_of_day` and optional `step_order`, `tierForPrice`.

**Exports**: `PRODUCT_STEPS`, `PRICE_TIERS`, `SKIN_TYPES`, `CONCERN_TYPES`, `CatalogueProduct`, `Catalogue`, `tierForPrice`, union types
**Dependencies**: none

---

## catalogueData

**File**: `data/catalogue.json`
**Type**: Static data (**63 products**) with `scripts/validateCatalogue.ts` as its validator
**Responsibility**: Curated Indian-market catalogue. Per step: cleanser 12, treatment 32, moisturiser 10, sunscreen 9. Per tier: budget 22+, mid 18+, premium 4+. **26 products have `image_url` as absolute `https://` URLs.** New optional fields in updated entries: `time_of_day` and `step_order`. IDs run c001–c012, t001–t032, m001–m010, s001–s009.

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
**Responsibility**: `candidates`, `score`, `pickByStep` per SPEC §10 steps 3 to 5. Tolerates unknown concerns and severities, never changes its input. Called by `lib/recommendService.ts`. Pure: imports only `./catalogue.ts` and `./ingredientMap.ts`. Exports `AnalysisInput`, `Severity`, `PickedProduct`, `candidates`, `score`, `pickByStep`. `candidates` also applies the `fragrance_free` flag and compares ingredients through `toIngredientId`; `pickByStep` may omit a step and adds `outside_budget`.

**Dependencies**: `lib/ingredientMap.ts`, `lib/catalogue.ts`

---

## explanationGuard

**File**: `lib/explanationGuard.ts`
**Type**: Pure rules module (B6)
**Responsibility**: `guardExplanation(product, explanation, catalogue)` returns `GuardResult { ok, unverifiedMentions }`; regex word-boundary match of every catalogue-wide ingredient term absent from this product's `all_ingredients`. Imported by `lib/recommendWhy.ts` (header and imports only were read this run). Tested by `__tests__/explanationGuard.test.ts`.

**Dependencies**: `lib/catalogue.ts` types

---

## consent

**File**: `lib/consent.ts`
**Type**: Pure rules module
**Responsibility**: Consent entry stored under `df_consent` with notice version; `hasConsent` fails closed on bad storage or JSON. `CONSENT_NOTICE` promises the photo is not stored, is discarded after one analysis, and is never used to train AI models.

**Exports**: `CONSENT_KEY`, `NOTICE_VERSION`, `CONSENT_NOTICE`, `ConsentStorage`, `ConsentEntry`, `giveConsent`, `hasConsent`, `clearConsent`
**Dependencies**: none
