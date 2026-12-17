# Component Inventory — trika-maiverix (Daily Face)

## AnalyzeAPIRoute

> Stale since PR #13 (the stub was replaced; not re-read at b1238a8 or c1e709a). The UploadPage entry below was re-read in full at this run (c1e709a). The ReportPage, llmProviderLayer, readLimited and qualityMessages entries predate PR #13 and PR #14.

**File**: `app/api/analyze/route.ts`
**Type**: Next.js Route Handler (server)
**Responsibility**: Was a stub at a80ea8f. Since PR #13 it is a real vision-model wrapper (`lib/analyzeService.ts`, `lib/analyzeUpload.ts`). Not re-read this run.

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

**Dependencies**: `next/image`, `lib/catalogue.ts` (`ProductStep`), `lib/recommendations.ts` (`productImageSrc`, `RecommendedProduct`)

---

## recommendationsView

**File**: `lib/recommendations.ts`
**Type**: Pure view-logic module
**Responsibility**: Labels, price bands, grouping by step, price format, out-of-tier label, the dermatologist banner rule, and the `RecommendedProduct`/`RecommendAnalysis` types. **Contains `productImageSrc`**, the function with the in-app-path guard that is the root cause of the generic-images bug. API in `api-documentation.md`.

**Dependencies**: `lib/catalogue.ts`

---

## UploadPage (re-read at c1e709a, 2026-12-17)

**File**: `app/upload/page.tsx` (501 lines)
**Type**: React client component (`'use client'`), wrapped in `ConsentGuard`
**Responsibility**: Orchestrates photo submission — camera or file selection, size validation, face detection, resize, API call, error handling, navigation to report. It is the real capture and upload boundary and the primary consent enforcement point.

**State**: `status` (`'idle' | 'preview' | 'submitting' | 'error' | 'camera'`), `file`, `previewUrl`, `error`, `errorKind` (`'general' | 'retake' | 'retry'`), `isCameraAvailable`; refs for the input, stream, video, resized blob, and skin analysis result.

**Key interactions** (re-read this run, all line numbers in `app/upload/page.tsx`)
- `handleOpenCamera` (:157): requires consent, sets `status: 'camera'`, calls `openCamera(videoRef.current!)` from `lib/cameraCapture`. **`openCamera` always requests `facingMode: 'environment'` (rear camera), no camera-flip button is rendered.** `NotAllowedError` shows a "Camera access is blocked" message; other errors show a generic "Could not open camera" message.
- Camera viewfinder JSX (:331–358): `<video autoPlay playsInline muted>`, then two buttons — "Take Photo" (`btn-capture`) and "Cancel" (`btn-cancel-camera`). **No flip-camera or camera-switch button exists.**
- `handleCapturePhoto` (:179): calls `captureFrame(videoRef.current!)`, stops the stream, creates a `File` from the blob, calls `handleFile`.
- `handleFile` (:109): validates size ≤ 10 MB, sets the preview URL, `status: 'preview'`.
- File path: `<input type="file" accept="image/jpeg,image/png">` (:432–439). **No `capture` attribute** — the file chooser is unrestricted and is not related to the camera bug.
- `handleSubmit` (:200): requires consent, face check (lazy MediaPipe), landmarker skin analysis (lazy, non-fatal), `resizeImage`, then calls `sendPhoto`.
- `sendPhoto` (:252): checks `REPORT_SOURCE` (from `NEXT_PUBLIC_REPORT_SOURCE`); if `'browser'` mode, stores from `lib/analyzeOutcome`/`lib/browserAnalysis` and navigates to report without an API call; otherwise `fetch('/api/analyze', { signal })` with a 22 s client timeout (`ANALYZE_CLIENT_TIMEOUT_MS`), delegates outcome to `decideAnalyzeOutcome`. Consent is cleared only after the server responds.
- `handleRetry` (:139): resends the already-resized blob without a new face check, using `resizedRef.current`. Consent is still valid because it is now cleared only after a successful or erroneous server response.
- `handleChooseAnother` (:127): resets all state to `'idle'` for a retake.
- Error panel (:442–476): `role="alert"`, amber tokens; `errorKind === 'retake'` shows "Choose another photo" (`btn-choose-another`); `errorKind === 'retry'` shows "Try again" (`btn-retry-analysis`); `'general'` shows "Try again" with inline state reset.
- New imports vs prior scan: `lib/reportRows` (`readReportSource`), `lib/browserAnalysis` (`chooseAnalysisPath`, `BrowserSkin`), `lib/analyzeOutcome` (`decideAnalyzeOutcome`, `AnalyzeResponseInput`). The page no longer directly imports `lib/faceCheck` statically.
- Analysing overlay (:378–391): scan-line animation over the preview while submitting, with a "Analysing your skin…" label.
- Test ids: `btn-choose-photo`, `btn-upload-photo`, `btn-open-camera`, `btn-capture`, `btn-cancel-camera`, `btn-submit`, `camera-viewfinder`, `btn-choose-another`, `btn-retry-analysis`.

**Dependencies**: `lib/cameraCapture`, `lib/resizeImage`, `lib/qualityMessages`, `lib/consent`, `lib/site`, `lib/reportRows`, `lib/browserAnalysis`, `lib/analyzeOutcome`, `lib/faceCheck` (lazy), `ConsentGuard`, `Loader`, Next.js `useRouter`/`usePathname`

---

## cameraCapture (re-read at c1e709a, 2026-12-17)

**File**: `lib/cameraCapture.ts` (46 lines)
**Type**: Browser-only utility module

**Exports and behaviour**:
- `isCameraSupported(): boolean` — checks `navigator.mediaDevices.getUserMedia` is callable; returns `false` in Node.js.
- `openCamera(videoEl: HTMLVideoElement): Promise<MediaStream>` — calls `navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })`. **`facingMode: 'environment'` is hard-coded; this is the root cause of the camera-lock bug.** The constraint forces the rear-facing camera on mobile and suppresses the OS-level camera-flip button.
- `captureFrame(videoEl: HTMLVideoElement): Promise<Blob>` — draws the current video frame to `OffscreenCanvas`, returns a JPEG blob at quality 0.92. Falls back to 640×480 when dimensions are zero.
- `stopStream(stream: MediaStream | null): void` — stops all tracks; safe to call with `null`.

**Test coverage**: `__tests__/cameraCapture.test.ts` has 6 tests. Test 4 explicitly asserts `facingMode === 'environment'` — the fix will require this test to be updated to match the new signature or default.

**Dependencies**: `navigator.mediaDevices.getUserMedia`, `OffscreenCanvas`

---

## GuidePage (re-read at c1e709a, 2026-12-17)

**File**: `app/upload/guide/page.tsx` (56 lines)
**Type**: React server component (no client logic)
**Responsibility**: Displays five static photo tips (wrapped in `ConsentGuard`) and links to `/upload` on "I'm ready"; "Back" link goes to `/`; links to `/consent`. The tips mention "look straight at the camera" — neutral about which camera. No camera logic.

**Dependencies**: Next.js `Link`, `ConsentGuard`, `lib/site`

---

## FaceScanIllustration (re-read at c1e709a, 2026-12-17)

**File**: `app/_components/FaceScanIllustration.tsx` (109 lines)
**Type**: React server component
**Responsibility**: Homepage hero picture — `next/image` with `fill` and `sizes` on `/hero-face-sample.webp` (an AI-generated face) under a decorative SVG mesh (face landmark lines and dots) and scan-line animation on hover. Always dark by design. Uses hex colours (`#2dd4bf`, `#5eead4`, `#0a0f1a`, `#0d1b2a`) and one static inline `style` for the scan-line position. No camera logic, no `getUserMedia`, no relation to the camera capture bug. Decorative overlay badges: "SAMPLE · FACE SCAN" and "AI analysis".

**Dependencies**: `next/image`, `public/hero-face-sample.webp`, keyframes `scan-line` and `scan-mesh` in `app/globals.css`

---

## ReportPage

**File**: `app/report/page.tsx` (228 lines)
**Type**: React client component (`'use client'`)
**Responsibility**: Reads `df_analysis` (`:49`) and the optional `df_skin_analysis` (`:56`) with unguarded `JSON.parse`; renders `confidence` (`:80`), the dermatologist banner, `skin_type`, the browser-side skin analysis block, `summary` (when non-null, `:163-168`), concerns with severity badges and zones, `sensitivity_flags` (hidden when the first is `'none'`), the disclaimer ("Daily Face gives cosmetic guidance, not a medical diagnosis."), "See product recommendations" (`recommendations-link`) and "Analyse another photo" (to `/consent`). It never reads `photo_quality`.

**Key interactions**
- The banner shows only for `referral_flag` (`:84`), not for a `severe` concern (SPEC US-5 AC4 and the project rule want both; `needsDermatologistBanner` in `lib/recommendations.ts` has the rule).
- An analysis with `skin_type: null` (a stored quality failure) would render an empty skin-type card and an empty concerns list; the page does not guard it.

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
**Responsibility**: DailyFace homepage. Hero with `btn-get-started` to `/consent` and `FaceScanIllustration` (`hero-face`), then `HowItWorks`.

**Dependencies**: `next/link`, `HowItWorks`, `FaceScanIllustration`, `lib/site`

---

## HowItWorks

**File**: `app/_components/HowItWorks.tsx`
**Type**: React server component
**Responsibility**: `section#how-it-works`: ordered list of step cards from `HOW_IT_WORKS_STEPS` with a `StepIcon` badge and an arrow to the next step.

**Dependencies**: `lib/site`, `StepIcon`

---

## StepIcon

**File**: `app/_components/StepIcon.tsx`
**Type**: React server component
**Responsibility**: Inline SVG icon per step number (shield, book, camera, report), `text-brand`, `aria-hidden="true"`.

**Dependencies**: none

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
**Responsibility**: Sticky `header` with the logo (`next/image`, `/logo-navbar.png`, `header-brand` link to `/`) and `nav aria-label="Main"` mapping NAV_LINKS.

**Dependencies**: `next/image`, `next/link`, `lib/site`

---

## SiteFooter

**File**: `app/_components/SiteFooter.tsx`
**Type**: React server component
**Responsibility**: `footer` with `nav aria-label="Footer"` mapping FOOTER_LINKS, `p[data-testid=footer-disclaimer]` with DISCLAIMER, and `<Suspense fallback={null}><Copyright/></Suspense>`.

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
**Responsibility**: Pre-upload consent notice (`CONSENT_NOTICE` list), "I agree" checkbox, Continue button; clears earlier consent on mount, writes consent via `giveConsent(sessionStorage)` then `router.push('/upload/guide')`.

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
**Responsibility**: Shared shell for faq, about, terms, disclaimer, privacy: `PAGE_MAIN_CLASS`, one h1, intro, sections in a `max-w-3xl` column. Props `page`, `testId`, `children?`. Uses brand tokens since PR #14.

**Dependencies**: `lib/pages.ts` types, `lib/site`

---

## AboutPage

**File**: `app/about/page.tsx` (9 lines)
**Type**: React server component, route `/about`
**Responsibility**: Sets the browser title `About Us | DailyFace` and renders `ContentPage` with `PAGES.about`.

**Dependencies**: `ContentPage`, `lib/pages.ts`

---

## PrivacyPage

**File**: `app/privacy/page.tsx` (24 lines)
**Type**: React server component, route `/privacy`
**Responsibility**: Sets the title `Privacy | DailyFace`, renders `ContentPage` with `PAGES.privacy`, plus one child paragraph linking to `/consent`.

**Dependencies**: `ContentPage`, `lib/pages.ts`, `next/link`

---

## pagesContent

**File**: `lib/pages.ts` (141 lines)
**Type**: Plain data module
**Responsibility**: `PAGES: Record<PageKey, PageContent>` draft text for the five content pages.

**Dependencies**: `lib/consent.ts` (`CONSENT_NOTICE`), `lib/site.ts`

---

## GlobalStyles

**File**: `app/globals.css`
**Type**: Stylesheet
**Responsibility**: `@import "tailwindcss"` (v4) and the official brand palette as `:root` values, with a second set under `prefers-color-scheme: dark`, mapped to class names in `@theme inline`. Also: body font Plus Jakarta Sans, `::selection` colours, and two keyframes (`scan-line`, `scan-mesh`) for the hero (the upload page reuses `scan-line` for its analysing overlay).

**Dependencies**: none

---

## catalogue

**File**: `lib/catalogue.ts`
**Type**: Pure types and constants module
**Responsibility**: SPEC §9 catalogue contract: step, tier, skin-type and concern vocabularies, `CatalogueProduct` with optional `image_url`, optional `time_of_day` and optional `step_order`, `tierForPrice`.

**Dependencies**: none

---

## catalogueData

**File**: `data/catalogue.json`
**Type**: Static data (**63 products**) with `scripts/validateCatalogue.ts` as its validator
**Responsibility**: Curated Indian-market catalogue. Per step: cleanser 12, treatment 32, moisturiser 10, sunscreen 9. **26 products have `image_url` as absolute `https://` URLs.**

**Dependencies**: `lib/catalogue.ts` (validator only)

---

## consent

**File**: `lib/consent.ts`
**Type**: Pure rules module
**Responsibility**: Consent entry stored under `df_consent` with notice version; `hasConsent` fails closed on bad storage or JSON.

**Exports**: `CONSENT_KEY`, `NOTICE_VERSION`, `CONSENT_NOTICE`, `ConsentStorage`, `ConsentEntry`, `giveConsent`, `hasConsent`, `clearConsent`
**Dependencies**: none
