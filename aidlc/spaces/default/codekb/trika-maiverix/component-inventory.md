# Component Inventory — trika-maiverix (Daily Face)

## AnalyzeAPIRoute

**File**: `app/api/analyze/route.ts` (21 lines)
**Type**: Next.js Route Handler (server)
**Responsibility**: Thin wrapper for `POST /api/analyze`. Creates the service dependencies once per process (`createAnalyzeDeps()`) so the daily cap persists, records `startedAt`, sets an 18 s abort timer, reads the photo with `readPhoto`, calls `handleAnalyze`, returns `Response.json(result.body, { status })`, clears the timer in `finally`. No consent check or authentication; the route file itself has no test.

**Dependencies**: `lib/analyzeService.ts`, `lib/analyzeUpload.ts`

---

## analyzeService

**File**: `lib/analyzeService.ts` (289 lines)
**Type**: Service module (server), no Next.js imports
**Responsibility**: The whole analysis flow with injected `AnalyzeDeps` (providers, budget, `maxOutputTokens`, `now`, `setTimer`, `log`): kill switch and key check, fixed prompt plus photo, at most two attempts inside one 18 s deadline, strict validation, settled summary, one summary log line and one line per failed attempt. A valid "unusable photo" answer ends the loop at the first provider (`:203-209`) and is logged as `unusable_photo`, without the reason. Never invents an analysis. No cache. Tested by `__tests__/analyzeService.test.ts` (21 cases).

**Dependencies**: `lib/analyzePrompt.ts`, `lib/analyzeSummary.ts`, `lib/analyzeUpload.ts` (type), `lib/contract.ts`, `lib/qualityMessages.ts`, `lib/llm/*`

---

## analyzeUpload

**File**: `lib/analyzeUpload.ts` (73 lines)
**Type**: Server utility
**Responsibility**: `readPhoto` reads the multipart body as a stream with a 4 MB limit, takes the `front` file and judges JPEG or PNG from its first bytes. The photo stays in memory. Never throws. It does not inspect image metadata.

**Dependencies**: `lib/readLimited.ts`

---

## analyzePrompt

**File**: `lib/analyzePrompt.ts` (92 lines)
**Type**: Pure module (server-only by the static test list)
**Responsibility**: The fixed system and user prompt, built from the §8 vocabularies, and `ANALYSIS_JSON_SCHEMA`. Line 40 tells the model to refuse a photo with "a filter or heavy editing (filter_detected)" and to add nothing else about the skin; line 36 says a usable photo never has a reason. The schema allows any of the five reasons whatever `usable` is. Tested by `__tests__/analyzePrompt.test.ts` (8 cases), which checks the vocabulary and the schema but not the filter sentence.

**Dependencies**: `lib/contract.ts`

---

## analyzeSummary

**File**: `lib/analyzeSummary.ts` (189 lines)
**Type**: Pure module (server-only by the static test list)
**Responsibility**: Checks the model's summary (2 to 4 sentences, 600 characters, no medical claim, no skin type, concern or zone absent from the result) and replaces a failing one with a template. An unusable photo has no summary. It has no rule about filters.

**Dependencies**: `lib/contract.ts`, `lib/recommendWhy.ts` (`containsClaimWord`, `countEndings`)

---

## contract

**File**: `lib/contract.ts` (190 lines)
**Type**: Pure types and validator module (server and browser)
**Responsibility**: The SPEC §8 vocabularies, the `UsableAnalysis` and `UnusableAnalysis` types and the strict validator. It runs twice per photo: on the model's answer and on the server's answer in the browser. Where a filter signal is lost:
- `usable: false`: `qualityFail` replaces the whole answer (`:145-149`).
- `usable: true` with a known reason: the reason becomes null (`:151-156`, `:170`); the type allows only null (`:55`).

Tested by `__tests__/contract.test.ts` (12 cases).

**Dependencies**: `lib/catalogue.ts`, `lib/qualityMessages.ts` (type)

---

## analyzeOutcome

**File**: `lib/analyzeOutcome.ts` (70 lines)
**Type**: Pure decision module (browser)
**Responsibility**: Turns the answer of `/api/analyze` into `report`, `retake` or `error`. Any `usable: false` is a `retake` with the reason's fixed message and nothing stored (`:54-58`). A `report` decision carries only the analysis to store; it has no message or warning. Tested by `__tests__/analyzeOutcome.test.ts` (8 cases).

**Dependencies**: `lib/contract.ts`, `lib/qualityMessages.ts`

---

## RecommendAPIRoute

**File**: `app/api/recommend/route.ts` (23 lines)
**Type**: Next.js Route Handler (server)
**Responsibility**: Thin wrapper for `POST /api/recommend`. Creates the service dependencies once per process (`createRecommendDeps({ catalogue })`) so the cache and daily cap persist, records `startedAt`, sets a 4.5 s abort timer (`DEADLINE_MS`), reads the body with `readLimited`, calls `handleRecommend`, returns `Response.json(result.body, { status })`, clears the timer in `finally`.

**Dependencies**: `data/catalogue.json`, `lib/catalogue.ts` (type), `lib/readLimited.ts`, `lib/recommendService.ts`

---

## recommendService

**File**: `lib/recommendService.ts` (293 lines)
**Type**: Service module (server), no Next.js imports
**Responsibility**: The whole recommend flow with injected `RecommendDeps` (providers, catalogue, cache, budget, `maxOutputTokens`, `now`, `setTimer`, `log`): parse and clean the body, pick products with B3 (allergy ingredients left out), serve a cache hit, honour the kill switch and no-key case, try each enabled provider in order (Gemini max 2500 ms, Groq max 1500 ms and only with 500 ms left, one deadline of 4500 ms), validate the answer with `readWhyAnswer`, cache only complete answers, fill gaps with template sentences, log one summary line and one line per failed attempt. `callProvider` pairs each call with its own `AbortController` and an injected timer. Any exception becomes `500 internal_error` with a fixed message. Log lines are closed unions (`LogSource`, `SummaryOutcome`, `AttemptOutcome`) with `ms` and no user data. Tested by `__tests__/recommendService.test.ts` (29 cases) with fakes from `__tests__/recommendFakes.ts`.

**Dependencies**: `lib/recommend.ts`, `lib/recommendInput.ts`, `lib/recommendWhy.ts`, `lib/catalogue.ts`, `lib/llm/*`, `lib/readLimited.ts` (type)

---

## recommendInput

**File**: `lib/recommendInput.ts` (144 lines)
**Type**: Pure validator (server-only by the static test list)
**Responsibility**: `parseRecommendBody`/`cleanRecommendBody` validate the recommend body and return only the fields allowed to leave the server. Holds `ZONE_CODES` (the exact SPEC §8 zone list), `CleanSensitivityFlag`, `CleanConcern`, `CleanAnalysis`. Requires a valid `skin_type`; drops unknown concern types, severities, zones, flags and allergy ids; sorts for a stable cache key; caps concerns (9), zones (7) and summary text (500 characters). Lenient by design; it ignores `photo_quality`, `confidence` and `referral_flag`, so a photo-quality reason in the stored analysis cannot affect products.

**Dependencies**: `lib/catalogue.ts`, `lib/recommend.ts` (type), `lib/userEdits.ts`

---

## llmProviderLayer

**Files**: `lib/llm/types.ts`, `config.ts`, `budget.ts`, `cache.ts`, `gemini.ts`, `groq.ts`
**Type**: Server-only provider layer (B4, extended by A3)
**Responsibility**: `types.ts` the `LlmProvider` interface, `ProviderRequest` (text, one optional image, optional temperature), the six fixed error kinds; `config.ts` the only reader of the provider environment (`readLlmConfig`); `budget.ts` the in-memory daily cap per UTC day and kill switch; `cache.ts` the HMAC-keyed 10-minute, 100-entry sentence cache (recommend only); `gemini.ts` and `groq.ts` the adapters on plain `fetch`, key in a header, never throw, only fixed error kinds returned, temperature 0.2 unless the request sets it. Gemini enforces the JSON schema; Groq uses JSON mode and relies on the prompt and the validator. Tested by `llmProviders.test.ts` (exact request bodies, failure mapping, no key leakage) and `llmConfigBudgetCache.test.ts`.

**Dependencies**: `node:crypto` (cache only); no other imports between files except `./types.ts`

---

## readLimited

**File**: `lib/readLimited.ts` (77 lines)
**Type**: Server utility
**Responsibility**: `readBytesLimited` reads a request body up to `maxBytes` (default `MAX_BODY_BYTES` 32768), counting bytes actually read, ignoring `Content-Length`, stopping at the limit, ending on an abort signal. `readLimited` decodes the same bytes as UTF-8 text. The photo upload uses the byte reader with a 4 MB limit.

**Dependencies**: none

---

## RecommendationsPage

**File**: `app/recommendations/page.tsx` (252 lines)
**Type**: React client component (`'use client'`)
**Responsibility**: SPEC US-6 page (PLAN C3, C4) and the US-7 routine. Reads `df_analysis` and `df_edits`, keeps the budget choice, requests products for the edited analysis, and renders the banner, selector, one section per routine step and the morning and night routine.

**State**: `analysis`, `edits`, `choice` (`BudgetChoice`), `status` (`'loading' | 'ready' | 'error' | 'invalid_analysis'`), `products`, `attempt` (retry counter).

**Key interactions**
- A change of choice or a retry starts a new request; a late answer to an older one is dropped (`current` flag in the effect).
- No analysis: text and link to `/consent`. This also shows for the first render, before the effect reads storage.
- A step with no product shows `EMPTY_STEP_NOTE`.
- An `invalid_analysis` error shows "We could not use this skin analysis. Please retake your photo to get products." with a "Retake photo" link to `/upload`.
- The dermatologist banner uses `needsDermatologistBanner` on the unedited analysis, so removing a severe concern does not hide it.
- It has no disclaimer of its own; the footer shows one on every page. It does not read `photo_quality`.
- `RoutineSection` (same file) renders `buildRoutine(products)`.

**Data call**: `getRecommendations(applyEdits(analysis, edits), choice, undefined, edits.allergies)`; `df_analysis` read with an unguarded `JSON.parse` (`:35`).

**Dependencies**: `BudgetSelector`, `ProductCard`, `lib/recommendClient`, `lib/recommendations`, `lib/userEdits`, `lib/routine`, `lib/site` (`CARD_MAIN_CLASS`), Next.js `Link`

---

## ProductCard

**File**: `app/_components/ProductCard.tsx` (63 lines)
**Type**: React component (no directive; runs in the client because its parent does)
**Responsibility**: Shows one product in a two-column card. Left column: `ProductImage` (88 px wide on mobile, 176 px on sm, 208 px on md). Right column top: name, brand, price. Right column bottom: out-of-tier badge, key-ingredient chips, "Why this suits you" with the AI sentence. Props `product` (`RecommendedProduct`), `choice` (`BudgetChoice`).

**Dependencies**: `ProductImage`, `lib/recommendations` (`formatPrice`, `outOfTierLabel`)

---

## ProductImage

**File**: `app/_components/ProductImage.tsx` (111 lines)
**Type**: React client component (`'use client'`)
**Responsibility**: Shows a product's photo or a step-specific generic SVG drawing. Calls `productImageSrc(product)` to get the image source. If the source is a non-null string and is not the last failed src, renders `next/image` with `fill`, `sizes` and `onError`. Otherwise renders one of four inline SVG drawings (`DRAWINGS: Record<ProductStep, ReactNode>`) — a pump bottle (cleanser), dropper bottle (treatment), wide jar (moisturiser), or standing tube (sunscreen). All drawings use Tailwind brand classes. Since PR #15 the external catalogue photos load.

**State**: `failedSrc: string | null` — the src that last triggered `onError`, so the same URL is not retried for the same product within a render.

**Dependencies**: `next/image`, `lib/catalogue.ts` (`ProductStep`), `lib/recommendations.ts` (`productImageSrc`, `RecommendedProduct`), `next.config.ts` `images.remotePatterns`

---

## recommendationsView

**File**: `lib/recommendations.ts`
**Type**: Pure view-logic module
**Responsibility**: Labels, price bands, grouping by step, price format, out-of-tier label, the dermatologist banner rule, `productImageSrc`, and the `RecommendedProduct`/`RecommendAnalysis` types. API in `api-documentation.md`.

**Dependencies**: `lib/catalogue.ts`

---

## routine

**File**: `lib/routine.ts` (119 lines)
**Type**: Pure rules module (US-7)
**Responsibility**: `buildRoutine(products)` places the recommended products into morning and night steps with fixed ingredient rules and adds safety notes. No AI. Tested by `__tests__/routine.test.ts` (7 cases).

**Dependencies**: `lib/catalogue.ts`, `lib/ingredientMap.ts`

---

## userEdits

**File**: `lib/userEdits.ts` (89 lines)
**Type**: Pure rules module (server and browser)
**Responsibility**: What the user changes on the report: skin type, concerns marked wrong, and allergies from a closed list of 15. Reads `df_edits` safely and applies edits to a copy of the analysis, keeping every other field. Tested by `__tests__/userEdits.test.ts` (7 cases).

**Dependencies**: `lib/catalogue.ts`

---

## reportRows

**File**: `lib/reportRows.ts` (112 lines)
**Type**: Pure view-logic module
**Responsibility**: Builds the five rows of the report's Skin analysis section. By default the AI result fills a row and the browser-side analysis fills only swellness and skin colour, or everything when there is no AI result; `NEXT_PUBLIC_REPORT_SOURCE=browser` reverses the order. It does not use `photo_quality`. Tested by `__tests__/reportRows.test.ts` (9 cases).

**Dependencies**: none

---

## mockRecommend

**File**: `lib/mockRecommend.ts` — REMOVED (not in `git ls-files` at a80ea8f; B4 replaced it with `lib/recommendClient.ts`). `__tests__/mockRecommend.test.ts` is gone with it. Kept as a heading only so earlier references resolve.

---

## UploadPage

**File**: `app/upload/page.tsx` (477 lines)
**Type**: React client component (`'use client'`), wrapped in `ConsentGuard`
**Responsibility**: Orchestrates photo submission — camera or file selection, size validation, face check, resize, API call, retake and retry handling, navigation to report. It is the real capture and upload boundary and so the primary consent enforcement point.

**State**: `status` (`'idle' | 'preview' | 'submitting' | 'error' | 'camera'`), `errorKind` (`'general' | 'retake' | 'retry'`), `file`, `previewUrl`, `error`, `isCameraAvailable`; refs for the input, stream, video, resized photo and browser-side analysis.

**Key interactions** (lines at 4bf6751)
- Camera path (`handleOpenCamera` `:151`, `handleCapturePhoto` `:173`) and file path both end in `handleFile` (`:103`), which checks consent, the 10 MB limit (`MAX_BYTES` `:16`; input `accept="image/jpeg,image/png"` `:411`), and sets the preview.
- `handleSubmit` (`:194`): `requireConsent` → `checkFace` (lazy; a failure shows `FACE_CHECK_MESSAGES[reason]`) → `analyzeSkinFromFile` (non-fatal; logs the result to the console at `:223`) → `resizeImage` → `sendPhoto`.
- `sendPhoto` (`:246`): POST with a 22 s timeout, then `decideAnalyzeOutcome`. Consent is cleared only for `report` and `retake` (`:276`).
- `report` (`:278-292`): writes `df_analysis`, removes `df_edits`, writes `df_skin_analysis` if present, opens `/report` at once. There is no step for a message here.
- `retake` (`:295-297`): amber box (`role="alert"`, `:418-452`) with "Choose another photo", which forgets the photo; submit is disabled (`:457`). Consent was cleared, so the next photo goes through `/consent` again.
- `retry`: "Try again" resends the resized photo without a new face check.
- Text that already says no filters: `:377` and `:472`.
- Flushes photo state on soft navigation to `/upload` (`:89-101`); revokes object URLs (`:81-85`); no analytics or storage of the photo anywhere in the file.
- Test ids: `btn-choose-photo`, `btn-upload-photo`, `btn-open-camera`, `btn-capture`, `btn-cancel-camera`, `btn-submit`, `btn-choose-another`, `btn-retry-analysis`, `camera-viewfinder`.

**Dependencies**: `lib/analyzeOutcome`, `lib/cameraCapture`, `lib/faceCheck` (lazy), `lib/resizeImage`, `lib/qualityMessages`, `lib/consent`, `lib/site`, `ConsentGuard`, `Loader`, Next.js `useRouter`/`usePathname`

---

## GuidePage

**File**: `app/upload/guide/page.tsx` (56 lines)
**Type**: React server component (no client logic)
**Responsibility**: Displays static photo tips, "No makeup, no filters" among them (`:8`), wrapped in `ConsentGuard`, and links to /upload on "I'm ready"; "Back" link goes to `/`. Points to the consent page for how the photo is used.

**Dependencies**: `ConsentGuard`, `lib/site`, Next.js `Link`

---

## ReportPage

**File**: `app/report/page.tsx` (423 lines)
**Type**: React client component (`'use client'`)
**Responsibility**: Shows the stored result with the user's edits applied. Top to bottom: title and confidence, dermatologist banner, skin type, "Your details" or the edit panel (skin type, concerns, allergies), Skin analysis rows, summary, other concerns, sensitivity flags, disclaimer, "See product recommendations" (with an AI result only) and "Analyse another photo" (to `/consent`).

**Key interactions**
- Reads `df_analysis`, `df_skin_analysis` (both with unguarded `JSON.parse`) and `df_edits` after mount. "No analysis found" shows only when both results are missing.
- The stored object includes `photo_quality`, but the local `Analysis` type (`:20-27`) does not, and nothing on the page reads it.
- The banner shows only for `referral_flag` (`:132`), not for a `severe` concern (SPEC US-5 AC4 and the project rule want both; `needsDermatologistBanner` in `lib/recommendations.ts` has the rule).
- The amber notice look at `:133` is the existing pattern for a warning on this page.
- The summary text is the stored one; edits do not change it.
- No face diagram or zone overlay: zones are shown as text.
- Colours use brand tokens throughout since PR #14.

**Dependencies**: sessionStorage, `lib/reportRows`, `lib/userEdits`, `lib/catalogue`, Next.js `Link`, `lib/site` (`CARD_MAIN_CLASS`, `CARD_CLASS`)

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
**Responsibility**: APP_NAME `DailyFace`, APP_DESCRIPTION, COPYRIGHT_OWNER (`DailyFace by Trika Technologies`, used by the footer copyright line), DISCLAIMER; layout classes `CONTAINER_CLASS`, `PAGE_MAIN_CLASS`, `CARD_MAIN_CLASS`, `CARD_CLASS`; `SiteLink {label, href, testId, button?}`, NAV_LINKS (3), FOOTER_LINKS (6), HOW_IT_WORKS_STEPS (4 `{title, text}`), `copyrightLine(year)`.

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

**File**: `app/_components/ContentPage.tsx` (84 lines)
**Type**: React server component
**Responsibility**: Shared shell for faq, about, terms, disclaimer, privacy: `PAGE_MAIN_CLASS`, one h1, optional intro, sections in a `max-w-3xl` column (h2, then paragraphs or a bulleted or numbered list, with one optional link), optional children after the sections. Props `page`, `testId`, `children?`. Uses brand tokens since PR #14, pinned by `__tests__/brand-colors.test.ts`. Pinned by `__tests__/pages.test.ts` (pages must use `<ContentPage`) and `layout.test.ts` (shell classes).

**Dependencies**: `lib/pages.ts` types, `lib/site`, `next/link`

---

## AboutPage

**File**: `app/about/page.tsx`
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

**File**: `lib/pages.ts` (173 lines)
**Type**: Plain data module
**Responsibility**: `PAGES: Record<PageKey, PageContent>` draft text for the five content pages. The About entry holds the supplied copy in five sections, with a bulleted list, a numbered list and two links. Tested by `__tests__/pages.test.ts`, which checks the exact About text and reads each route's source text (metadata, `<ContentPage`, no `'use client'`).

**Dependencies**: `lib/consent.ts` (`CONSENT_NOTICE`), `lib/site.ts` (`DISCLAIMER`)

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

Also: body font Plus Jakarta Sans, `::selection` colours, and two keyframes (`scan-line`, `scan-mesh`) for the hero (the upload page reuses `scan-line` for its analysing overlay). README.md names the same teal and amber.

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
**Responsibility**: Two lazily created MediaPipe singletons. `checkFace(file)` (FaceDetector) returns `{ok: true}` for exactly one face, else `{ok: false, reason: 'no_face' | 'multiple_faces'}`; it has no light, blur or filter check. `analyzeSkinFromFile(file)` / `analyzeSkinFromLandmarks` / `detectFaceLandmarks` (FaceLandmarker, one face) sample pixels over zone landmark ranges and return a `SkinAnalysis` (`skin_type`, `skin_color`, `acne`, `pores`, `dark_spots`, `redness`, `swellness` each `{present, severity, zones}`, `confidence`) — not the SPEC §8 shape. The values come from raw pixel colour and brightness, so a colour or smoothing filter changes them too; nothing corrects for that. No test (needs browser globals). Only the report page consumes the result (through `df_skin_analysis`).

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

**File**: `lib/qualityMessages.ts` (51 lines)
**Type**: Constants module (isomorphic)
**Responsibility**: All fixed user text of the analysis flow: the five photo-quality reasons, a generic retake text, the five API error codes, three fallbacks (network, timeout, unreadable answer) and the two face-check errors. Header comment: "PM/UX: edit these strings before the demo". Every quality message asks for another photo, `filter_detected` included (`:16`); there is no text for a warning that continues.

**Exports**: `QUALITY_MESSAGES`, `GENERIC_RETAKE_MESSAGE`, `ANALYZE_ERROR_MESSAGES`, `ANALYZE_FALLBACK_MESSAGES`, `FACE_CHECK_MESSAGES`, `PhotoQualityReason`, `AnalyzeErrorCode`, `FaceCheckError`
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
**Responsibility**: Curated Indian-market catalogue. Per step: cleanser 12, treatment 32, moisturiser 10, sunscreen 9. Per tier: budget 22+, mid 18+, premium 4+. **26 products have `image_url` as absolute `https://` URLs.** Optional fields in some entries: `time_of_day` and `step_order`. IDs run c001–c012, t001–t032, m001–m010, s001–s009.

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
**Responsibility**: `candidates`, `score`, `pickByStep` per SPEC §10 steps 3 to 5. Tolerates unknown concerns and severities, never changes its input. Called by `lib/recommendService.ts`. Pure: imports only `./catalogue.ts` and `./ingredientMap.ts`. Exports `AnalysisInput`, `Severity`, `PickedProduct`, `candidates`, `score`, `pickByStep`. `candidates` also applies the `fragrance_free` flag and the user's allergies, and compares ingredients through `toIngredientId`; `pickByStep` may omit a step and adds `outside_budget`.

**Dependencies**: `lib/ingredientMap.ts`, `lib/catalogue.ts`

---

## explanationGuard

**File**: `lib/explanationGuard.ts`
**Type**: Pure rules module (B6)
**Responsibility**: `guardExplanation(product, explanation, catalogue)` returns `GuardResult { ok, unverifiedMentions }`; regex word-boundary match of every catalogue-wide ingredient term absent from this product's `all_ingredients`. Imported by `lib/recommendWhy.ts`. Tested by `__tests__/explanationGuard.test.ts`.

**Dependencies**: `lib/catalogue.ts` types

---

## consent

**File**: `lib/consent.ts`
**Type**: Pure rules module
**Responsibility**: Consent entry stored under `df_consent` with notice version; `hasConsent` fails closed on bad storage or JSON. `CONSENT_NOTICE` promises the photo is not stored, is discarded after one analysis, and is never used to train AI models.

**Exports**: `CONSENT_KEY`, `NOTICE_VERSION`, `CONSENT_NOTICE`, `ConsentStorage`, `ConsentEntry`, `giveConsent`, `hasConsent`, `clearConsent`
**Dependencies**: none
