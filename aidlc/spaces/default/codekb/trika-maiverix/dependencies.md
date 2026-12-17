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

zod 4.6.7 is installed but only as a dev-only transitive dependency of `eslint-plugin-react-hooks` (`package-lock.json:3548`, `:6667`); it is not declared in `package.json`.

## Internal Cross-Module Dependencies

Camera capture area (re-read this run, commit c1e709a):

```
app/upload/page.tsx
  → lib/cameraCapture.ts   (isCameraSupported, openCamera, captureFrame, stopStream)
  → lib/resizeImage.ts     (direct import)
  → lib/qualityMessages.ts (FACE_CHECK_MESSAGES)
  → lib/consent.ts         (clearConsent, hasConsent)
  → lib/faceCheck.ts       (dynamic import on submit: checkFace, analyzeSkinFromFile)
  → lib/reportRows.ts      (readReportSource)
  → lib/browserAnalysis.ts (chooseAnalysisPath, BrowserSkin)
  → lib/analyzeOutcome.ts  (decideAnalyzeOutcome, AnalyzeResponseInput)
  → lib/site.ts            (CARD_CLASS, CARD_MAIN_CLASS)
  → app/_components/ConsentGuard.tsx
  → app/_components/Loader.tsx
  → next/navigation
  → POST /api/analyze (fetch)
  → sessionStorage['df_analysis'], ['df_skin_analysis'], ['df_edits'] (write)

lib/cameraCapture.ts → navigator.mediaDevices.getUserMedia, OffscreenCanvas (browser only)

app/_components/FaceScanIllustration.tsx → next/image (public/hero-face-sample.webp)
  note: no camera dependencies; purely decorative

app/upload/guide/page.tsx → app/_components/ConsentGuard.tsx, next/link, lib/site.ts
```

Recommendations and catalogue area (verified at commit 16c84e5):

```
app/recommendations/page.tsx
  → lib/recommendClient.ts   (getRecommendations, RecommendError)
  → lib/recommendations.ts   (DEFAULT_BUDGET, EMPTY_STEP_NOTE, buildStepSections,
                               needsDermatologistBanner, BudgetChoice, RecommendAnalysis,
                               RecommendedProduct)
  → lib/site.ts              (CARD_MAIN_CLASS)
  → app/_components/BudgetSelector.tsx
  → app/_components/ProductCard.tsx
  → next/link

app/_components/ProductCard.tsx
  → app/_components/ProductImage.tsx
  → lib/recommendations.ts   (formatPrice, outOfTierLabel, BudgetChoice, RecommendedProduct)

app/_components/ProductImage.tsx
  → lib/catalogue.ts         (ProductStep type)
  → lib/recommendations.ts   (productImageSrc, RecommendedProduct)
  → next/image

lib/recommendations.ts
  → lib/catalogue.ts         (PRODUCT_STEPS, CatalogueProduct, PriceTier, ProductStep)

app/api/recommend/route.ts
  → data/catalogue.json
  → lib/catalogue.ts         (Catalogue type)
  → lib/readLimited.ts
  → lib/recommendService.ts

lib/recommendService.ts
  → lib/recommend.ts, lib/catalogue.ts, lib/recommendInput.ts, lib/recommendWhy.ts,
    lib/readLimited.ts (type)
  → lib/llm/budget.ts, cache.ts, config.ts, gemini.ts, groq.ts, types.ts

lib/recommendInput.ts → lib/catalogue.ts, lib/recommend.ts (type)
```

Shell and report (prior scan):

```
app/layout.tsx → SiteHeader, SiteFooter, lib/site.ts, next/font/google, app/globals.css
SiteHeader → lib/site.ts, next/image (public/logo-navbar.png), next/link
SiteFooter → Copyright → lib/site.ts, next/cache
HowItWorks → StepIcon, lib/site.ts
FaceScanIllustration → next/image (public/hero-face-sample.webp)
ContentPage → lib/pages.ts (types), lib/site.ts
ConsentGuard → lib/consent.ts, next/navigation
```

Rest of the app (prior scans):

```
lib/recommend.ts → lib/catalogue.ts, lib/ingredientMap.ts
lib/ingredientMap.ts → lib/catalogue.ts (CONCERN_TYPES, ConcernType only)
lib/explanationGuard.ts → lib/catalogue.ts (types only)
lib/catalogue.ts, lib/consent.ts, lib/qualityMessages.ts, lib/site.ts → none
lib/pages.ts → lib/consent.ts, lib/site.ts
scripts/validateCatalogue.ts → lib/catalogue.ts, node:fs, node:path; reads data/catalogue.json
app/consent/page.tsx → lib/consent, next/navigation
lib/faceCheck.ts → @mediapipe/tasks-vision, browser globals
lib/resizeImage.ts → createImageBitmap, OffscreenCanvas
__tests__/layout.test.ts → lib/site.ts; reads page and component source text
```

No circular imports were found in the area read this run.

Navigation links: `/` → `/consent`; consent → `/upload/guide`; guide → `/` ("Back"), `/upload`, `/consent`; upload error "Choose another photo" resets to `'idle'`; upload error "Try again" (retry kind) resends via `handleRetry`; report → `/recommendations`, `/consent`; recommendations (no analysis) → `/consent`.

## Change Impact: camera switch fix (this intent)

| Change | Also affects |
|---|---|
| `openCamera` accepts a `facingMode` parameter or changes its default | `__tests__/cameraCapture.test.ts` test 4 asserts `facingMode === 'environment'`; must be updated |
| Add `facingMode` state + flip button to `app/upload/page.tsx` viewfinder | No test currently covers the upload page JSX; `__tests__/layout.test.ts` reads its source for layout classes (non-behavioural) |
| No change to the file-upload path (`<input type="file">`) | The file chooser has no `capture` attribute and is not restricted |
| No change to `lib/faceCheck.ts`, `lib/resizeImage.ts`, `lib/analyzeOutcome.ts` | Those modules are not affected by the camera facing direction |

## Change Impact: content page text (About Us)

| Change | Also affects |
|---|---|
| `PAGES.about` text in `lib/pages.ts` | Only the `/about` page; `__tests__/pages.test.ts:31-37` checks the text |
| `COPYRIGHT_OWNER` in `lib/site.ts` | Footer copyright on every page, the About text, `pages.test.ts:34`, `site.test.ts:51-56` |

## Change Impact: product image fix (active intent)

| Change | Also affects |
|---|---|
| Extend `productImageSrc` to accept `^https?://` URLs | `__tests__/recommendations.test.ts` may assert the exact return value for a URL with `?`; verify the test still passes |
| Add `images.remotePatterns` to `next.config.ts` | Build only; no test covers it. Must list all 13 external hosts (or use a wildcard) |
| No change to `data/catalogue.json`, `lib/catalogue.ts`, or the route/service layer | Image URLs already flow through; fix is display-layer only |

## Change Impact: analyze endpoint (PLAN A3-A5, delivered PR #13)

The seams described in earlier scans have been implemented. The specific file list for the new analyze modules is in `code-structure.md`.

## Runtime-Only External Resources

- MediaPipe WASM: `cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm`
- BlazeFace TFLite: `storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite`
- FaceLandmarker: `storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`
- Google Fonts (Plus Jakarta Sans, Geist Mono) via `next/font/google` at build time
- Gemini and Groq HTTPS APIs, called from the server only
- **Product image CDNs (13 hosts, currently blocked)**: scdn.speedsize.com, www.cetaphil.in, www.ceraveindia.com, images.ctfassets.net, www.laroche-posay.co.in, theordinary.com, plumgoodness.com, www.dotandkey.com, www.paulaschoice.in, www.cosrx.com, onemg.gumlet.io, images-static.nykaa.com, www.reequil.com

## Planned Dependencies (not yet added)

- `zod` — API contract validation (task A1); not installed as a direct dependency.
- A vision-capable provider for `/api/analyze` (open decision, SPEC §16): Gemini or Groq through the existing adapters.

## Security Notes

- No API keys in the codebase; server-only reads in `lib/llm/config.ts`; `.env.example` has the names only.
- Photos must stay in memory on the server: no `fs` or database use exists for them today.
- CDN resources are loaded unpinned (`@latest`) and without SRI; network loss blocks face detection.
- `/api/analyze` is unauthenticated and consent-unaware (consent is a browser-only check).
- Product image URLs are external brand/retailer CDNs; no key or personal data is included in them.
