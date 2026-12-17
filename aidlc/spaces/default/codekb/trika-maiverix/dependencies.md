# Dependencies — trika-maiverix (Daily Face)

## External Production Dependencies

| Package | Version | License | Used in |
|---|---|---|---|
| next | 16.5.1 | MIT | Entire application framework |
| react | 19.3.1 | MIT | All components |
| react-dom | 19.3.1 | MIT | DOM rendering |
| @mediapipe/tasks-vision | ^1.4.0 | Apache-2.0 | lib/faceCheck.ts (dynamic import, browser-only) |

## External Dev Dependencies

| Package | Version | Purpose |
|---|---|---|
| tailwindcss, @tailwindcss/turbopack | 4.3.3 | CSS utilities and Turbopack loader |
| typescript | ^5 | Type checking |
| eslint, eslint-config-next | ^10, 16.5.1 | Linting |
| @types/node, @types/react, @types/react-dom | ^20, ^19, ^19 | Type definitions |

## Internal Cross-Module Dependencies

Analyze, upload and report area (verified at 4bf6751):

```
app/upload/page.tsx
  → lib/analyzeOutcome.ts   (decideAnalyzeOutcome)
  → lib/resizeImage.ts, lib/cameraCapture.ts
  → lib/qualityMessages.ts  (FACE_CHECK_MESSAGES)
  → lib/consent.ts          (clearConsent, hasConsent)
  → lib/faceCheck.ts        (dynamic import on submit: checkFace, analyzeSkinFromFile)
  → lib/site.ts, app/_components/ConsentGuard.tsx, app/_components/Loader.tsx, next/navigation
  → POST /api/analyze (fetch), sessionStorage df_analysis, df_skin_analysis, df_edits

lib/analyzeOutcome.ts → lib/contract.ts, lib/qualityMessages.ts
lib/contract.ts       → lib/catalogue.ts, lib/qualityMessages.ts (type)

app/api/analyze/route.ts → lib/analyzeService.ts, lib/analyzeUpload.ts
lib/analyzeService.ts
  → lib/analyzePrompt.ts, lib/analyzeSummary.ts, lib/analyzeUpload.ts (type)
  → lib/contract.ts, lib/qualityMessages.ts
  → lib/llm/budget.ts, config.ts, gemini.ts, groq.ts, types.ts
lib/analyzeUpload.ts  → lib/readLimited.ts
lib/analyzePrompt.ts  → lib/contract.ts
lib/analyzeSummary.ts → lib/contract.ts, lib/recommendWhy.ts (containsClaimWord, countEndings)

app/report/page.tsx
  → lib/reportRows.ts, lib/userEdits.ts, lib/catalogue.ts (SKIN_TYPES), lib/site.ts, next/link
  → sessionStorage df_analysis, df_skin_analysis, df_edits (own local types)

lib/userEdits.ts      → lib/catalogue.ts
lib/recommendInput.ts → lib/catalogue.ts, lib/recommend.ts (type), lib/userEdits.ts
lib/reportRows.ts, lib/qualityMessages.ts → none
lib/llm/gemini.ts, groq.ts → lib/llm/types.ts
lib/llm/cache.ts → node:crypto
lib/llm/config.ts, budget.ts, types.ts → none (config reads process.env)
```

Recommendations and catalogue area (imports refreshed at 4bf6751):

```
app/recommendations/page.tsx
  → lib/recommendClient.ts   (getRecommendations, RecommendError)
  → lib/recommendations.ts   (DEFAULT_BUDGET, EMPTY_STEP_NOTE, buildStepSections,
                               needsDermatologistBanner, types)
  → lib/userEdits.ts, lib/routine.ts, lib/site.ts (CARD_MAIN_CLASS)
  → app/_components/BudgetSelector.tsx, ProductCard.tsx, next/link

app/_components/ProductCard.tsx
  → app/_components/ProductImage.tsx
  → lib/recommendations.ts   (formatPrice, outOfTierLabel, BudgetChoice, RecommendedProduct)

app/_components/ProductImage.tsx
  → lib/catalogue.ts         (ProductStep type)
  → lib/recommendations.ts   (productImageSrc, RecommendedProduct)
  → next/image

lib/recommendations.ts → lib/catalogue.ts
lib/recommendClient.ts → lib/recommendations.ts (types only)
lib/routine.ts         → lib/catalogue.ts, lib/ingredientMap.ts

app/api/recommend/route.ts
  → data/catalogue.json, lib/catalogue.ts (type), lib/readLimited.ts, lib/recommendService.ts

lib/recommendService.ts
  → lib/recommend.ts, lib/catalogue.ts, lib/recommendInput.ts, lib/recommendWhy.ts,
    lib/readLimited.ts (type)
  → lib/llm/budget.ts, cache.ts, config.ts, gemini.ts, groq.ts, types.ts

lib/recommendWhy.ts → lib/explanationGuard.ts, lib/catalogue.ts, lib/recommendInput.ts (type)
```

Static security constraints on this graph (`__tests__/recommendSecurity.test.ts`): the listed server modules import only relative files and `node:crypto`; no client component, `lib/recommendClient.ts` or `lib/analyzeOutcome.ts` may reach `lib/llm/`, `app/api/` or the listed server-only lib files; among the listed modules only `lib/llm/config.ts` may read `process.env` or name a key variable. The module list is static, so a new server module is covered only if it is added to the test.

Shell (prior scan):

```
app/layout.tsx → SiteHeader, SiteFooter, lib/site.ts, next/font/google, app/globals.css
SiteHeader → lib/site.ts, next/image (public/logo-navbar.png), next/link
SiteFooter → Copyright → lib/site.ts, next/cache
HowItWorks → StepIcon, lib/site.ts
FaceScanIllustration → next/image (public/hero-face-sample.webp)
ContentPage → lib/pages.ts (types), lib/site.ts, next/link
ConsentGuard → lib/consent.ts, next/navigation
```

Rest of the app (prior scans):

```
lib/recommend.ts → lib/catalogue.ts, lib/ingredientMap.ts
lib/ingredientMap.ts → lib/catalogue.ts (CONCERN_TYPES, ConcernType only)
lib/explanationGuard.ts → lib/catalogue.ts (types only)
lib/catalogue.ts, lib/consent.ts, lib/site.ts → none
lib/pages.ts → lib/consent.ts, lib/site.ts
scripts/validateCatalogue.ts → lib/catalogue.ts, node:fs, node:path; reads data/catalogue.json
app/consent/page.tsx → lib/consent, next/navigation
app/upload/guide/page.tsx → ConsentGuard, lib/site.ts, next/link
app/about/page.tsx, app/privacy/page.tsx → ContentPage, lib/pages.ts (privacy also next/link)
lib/faceCheck.ts → @mediapipe/tasks-vision, browser globals
lib/resizeImage.ts → createImageBitmap, OffscreenCanvas
__tests__/layout.test.ts → lib/site.ts; reads page and component source text (lists app/upload/page.tsx and app/report/page.tsx)
```

No circular imports were found in the area read this run. `lib/recommendInput.ts` is server-only; a client module that needs the zone list can use `ZONES` in `lib/contract.ts` instead.

Navigation links: `/` → `/consent`; consent → `/upload/guide`; guide → `/` ("Back"), `/upload`, `/consent`; report → `/recommendations`, `/consent`; recommendations → `/report` ("Back to your report"), `/consent` (no analysis), `/upload` (refused analysis).

## Change Impact: filter warning (active intent)

What each possible touch point also affects. This lists facts, not a chosen design.

| Touch point | Also affects |
|---|---|
| Prompt rules about filters (`lib/analyzePrompt.ts:25-26`, `:36`, `:40`) | Both providers; `analyzePrompt.test.ts` needs the code `filter_detected`, `usable`, `false` and `reason` to stay in the text. The wording also governs the other four reasons |
| JSON schema (`lib/analyzePrompt.ts:65-72`) | Already allows a reason with `usable: true`; `analyzePrompt.test.ts:82-107` pins fields and keywords |
| `UsableAnalysis.photo_quality` type and validator (`lib/contract.ts:55`, `:145-156`, `:170`) | Runs on the server and in the browser; `contract.test.ts:171-217`; `analyzeService.ts`, `analyzeSummary.ts` and `analyzeOutcome.ts` use the types |
| `usable: false` with `filter_detected` still returned by a model | `qualityFail` leaves no skin data, so there is nothing to continue with. `analyzeService.ts:203-209` stops at the first provider; `analyzeService.test.ts:244-261` pins one attempt for every reason |
| Decision (`lib/analyzeOutcome.ts:54-63`) | `analyzeOutcome.test.ts:35-41` expects `retake` for every reason |
| Stored analysis (`df_analysis`) | Read by the report and recommendations pages. `cleanRecommendBody` drops `photo_quality`, so products, prompts and the cache key do not change |
| Report page | Local `Analysis` type lacks `photo_quality`; `layout.test.ts:84-96` pins the two `<main>` elements and the card class; `brand-colors.test.ts` covers colours (not read in full) |
| `QUALITY_MESSAGES.filter_detected` | `contract.test.ts:60` needs the keys to be exactly the five reasons; `qualityMessages.test.ts` needs non-empty text. The text asks for another photo |
| Log outcomes (`lib/analyzeService.ts:48-64`) | Closed union, pinned by `analyzeService.test.ts:74-93` |
| SPEC §8 | Frozen: no new field or value |
| SPEC §15 | Every feature adds one log line |

## Change Impact: content page text (About Us)

| Change | Also affects |
|---|---|
| `PAGES.about` text in `lib/pages.ts` | Only the `/about` page; `__tests__/pages.test.ts` checks the exact text |
| `COPYRIGHT_OWNER` in `lib/site.ts` | Footer copyright on every page and `site.test.ts` |
| `PageSection` type or `ContentPage` markup | All five content pages; `pages.test.ts`, `layout.test.ts` and `brand-colors.test.ts` |
| `CONSENT_NOTICE` in `lib/consent.ts` | The consent page and the Privacy page; `NOTICE_VERSION` exists so a changed notice can require fresh consent |

## Change Impact: product images (delivered)

| Change | Also affects |
|---|---|
| `productImageSrc` in `lib/recommendations.ts` | `__tests__/recommendations.test.ts:135-161` pins accepted and rejected forms |
| A new image host | `images.remotePatterns` in `next.config.ts`; no test covers it |

## Change Impact: analyze endpoint (PLAN A3-A5, delivered)

| Change | Also affects |
|---|---|
| `ProviderRequest` or either adapter | `__tests__/llmProviders.test.ts` asserts the exact request bodies; both services build requests |
| `lib/readLimited.ts` | Both routes; `readLimited.test.ts` and `analyzeUpload.test.ts` |
| New server modules under `lib/` | Add to `NEW_MODULES` and the server-only lists in `recommendSecurity.test.ts` |
| Add a dependency | `package.json`, `package-lock.json`, SPEC §15 "zero new dependencies"; the "imports only relative files" test would fail for a listed module that imports it |
| When consent is cleared | `lib/consent.ts` semantics, `analyzeOutcome.test.ts:109-125` and `consent.test.ts` |
| Edit `app/upload/page.tsx` or `app/report/page.tsx` | `__tests__/layout.test.ts` reads their source for layout classes; no behavioural test exists |

## Change Impact: recommendations redesign (earlier scan, still accurate for shared files)

| Change | Also affects |
|---|---|
| Page, `ProductCard`, `BudgetSelector` markup | `recommendationsPage.test.ts` scans the page for banned colour classes and inline `style` |
| `image_url` values in the catalogue | Reach the card through the route unchanged; the validator accepts strings |
| New catalogue field other than `image_url`, `time_of_day`, `step_order` | `CatalogueProduct`, the validator (otherwise unchecked) and SPEC §9 |
| `CARD_CLASS` or `CARD_MAIN_CLASS` | Consent, guide, upload and report pages, and `layout.test.ts` |
| Labels, bands or note text in `lib/recommendations.ts` | `recommendations.test.ts` asserts the exact text |

## Runtime-Only External Resources

- MediaPipe WASM: `cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm`
- BlazeFace TFLite: `storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite`
- FaceLandmarker: `storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`
- Google Fonts (Plus Jakarta Sans, Geist Mono) via `next/font/google` at build time
- Gemini and Groq HTTPS APIs, called from the server only
- Product image CDNs: the 13 hosts listed in `technology-stack.md`, External Services

## Security Notes

- No API keys in the codebase; server-only reads in `lib/llm/config.ts`; `.env.example` has the names only. `.env.local` was not opened.
- Photos stay in memory on the server for one call; no `fs` or database use exists for them.
- The photo is sent to Gemini and, after a failed first attempt, to Groq. Text inside the picture is declared as data in the prompt.
- CDN resources are loaded unpinned (`@latest`) and without SRI; network loss blocks face detection.
- `/api/analyze` is unauthenticated and consent-unaware (consent is a browser-only check). It has a 4 MB body limit and a daily provider-call cap, but no per-caller limit. `/api/recommend` has a 32 KB body limit and its own cap.
- Product photos come from external brand and retailer CDNs through `next/image`; no key or personal data is in their addresses.
