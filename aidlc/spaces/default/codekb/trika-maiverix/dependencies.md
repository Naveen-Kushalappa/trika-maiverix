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

Recommendations area (verified this run):

```
app/recommendations/page.tsx
  → app/_components/BudgetSelector.tsx → lib/recommendations.ts
  → app/_components/ProductCard.tsx    → lib/recommendations.ts
  → lib/mockRecommend.ts    → data/catalogue.json; types from lib/catalogue.ts, lib/recommendations.ts
  → lib/recommendations.ts  → lib/catalogue.ts
  → lib/site.ts             (CARD_MAIN_CLASS, CARD_CLASS)
  → next/link
  ← sessionStorage['df_analysis'] (read)

lib/recommend.ts → lib/catalogue.ts, lib/ingredientMap.ts   (no caller yet except its test)
scripts/validateCatalogue.ts → lib/catalogue.ts, node:fs, node:path; reads data/catalogue.json
__tests__/recommendations.test.ts → lib/recommendations.ts
__tests__/mockRecommend.test.ts → lib/mockRecommend.ts; reads data/catalogue.json
__tests__/layout.test.ts → lib/site.ts; reads page and component source text
```

Shell and report (verified this run):

```
app/layout.tsx → SiteHeader, SiteFooter, lib/site.ts, next/font/google, app/globals.css
SiteHeader → lib/site.ts, next/image (public/logo-navbar.png), next/link
SiteFooter → Copyright → lib/site.ts, next/cache
HowItWorks → StepIcon, lib/site.ts
FaceScanIllustration → next/image (public/hero-face-sample.webp)
ContentPage → lib/pages.ts (types), lib/site.ts
ConsentGuard → lib/consent.ts, next/navigation
app/report/page.tsx → lib/site.ts, next/link; reads df_analysis, df_skin_analysis
```

Rest of the app (prior scans):

```
app/upload/page.tsx
  → lib/cameraCapture.ts    (camera path)
  → lib/faceCheck.ts        (dynamic import on submit)
  → lib/resizeImage.ts      (direct import)
  → lib/qualityMessages.ts  (direct import)
  → next/navigation         (useRouter)
  → sessionStorage['df_analysis'], ['df_skin_analysis'] (write)

lib/ingredientMap.ts → lib/catalogue.ts (CONCERN_TYPES, ConcernType only)
lib/explanationGuard.ts → lib/catalogue.ts (types only)
lib/catalogue.ts, lib/consent.ts, lib/qualityMessages.ts, lib/site.ts → none
lib/pages.ts → lib/consent.ts, lib/site.ts
__tests__/ingredientMap.test.ts → lib/ingredientMap.ts; reads data/catalogue.json
app/consent/page.tsx → lib/consent, next/navigation
app/upload/guide/page.tsx → ConsentGuard, next/link
app/api/analyze/route.ts → next/server (NextRequest type only)
lib/faceCheck.ts → @mediapipe/tasks-vision, browser globals
lib/resizeImage.ts → createImageBitmap, OffscreenCanvas
```

No circular imports were found in the recommendations area: `lib/mockRecommend.ts` and the components import `lib/recommendations.ts`, which imports only `lib/catalogue.ts`.

Navigation links: `/` → `/consent`; consent → `/upload/guide`; guide → `/` ("Back"), `/upload`, `/consent`; report → `/recommendations`, `/consent`; recommendations (no analysis) → `/consent`.

## Change Impact: recommendations redesign

| Change | Also affects |
|---|---|
| Page, `ProductCard`, `BudgetSelector` markup | Nothing else imports them; no test reads them |
| `image_url` values in the catalogue | Reaches the card through the mock unchanged; `mockRecommend.test.ts` compares against the same file, so it stays valid; the validator accepts strings |
| New catalogue field other than `image_url` | `CatalogueProduct`, the validator (otherwise unchecked) and SPEC §9 |
| Remote image addresses | `next.config.ts` `images.remotePatterns`, plus a new runtime dependency on each host |
| `CARD_CLASS` or `CARD_MAIN_CLASS` | Consent, guide, upload and report pages, and `layout.test.ts` |
| Labels, bands or note text in `lib/recommendations.ts` | `recommendations.test.ts` asserts the exact text |

No new npm package is needed for the redesign or for images.

## Runtime-Only External Resources

- MediaPipe WASM: `cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm`
- BlazeFace TFLite: `storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite`
- FaceLandmarker: `storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`
- Google Fonts (Plus Jakarta Sans, Geist Mono) via `next/font/google` at build time

## Planned Dependencies (not yet added)

- `zod` — API contract validation (task A1)
- Vision AI provider SDK (open decision #2, SPEC §16) and LLM SDK (tasks A4, B4)
- Planned route `app/api/recommend/route.ts` → `lib/recommend`, `lib/catalogue`, `lib/explanationGuard`, `data/catalogue.json`, and a server-only provider layer (Gemini primary, Groq fallback) built on Node `fetch` or an SDK (undecided; none installed). Both providers' keys come from environment variables.

Change impact of replacing the mock (provider-recommend-api scan):

| Change | Also affects |
|---|---|
| Page stops importing `lib/mockRecommend` | `RecommendAnalysis` type is imported from there by the page and `__tests__/mockRecommend.test.ts` |
| Delete or rename `lib/mockRecommend.ts` | `__tests__/mockRecommend.test.ts` fails to load |
| Edit `app/recommendations/page.tsx` | `__tests__/recommendationsPage.test.ts` scans it for banned colour classes and inline `style` only |
| Route imports `lib/recommend.ts` | Pure module; imports only `lib/catalogue.ts`, `lib/ingredientMap.ts`; no cycle risk |
| Route imports `lib/explanationGuard.ts` | Types only from `lib/catalogue.ts` |
| Browser bundle | Once the page calls the route, the catalogue leaves the client bundle unless other client code imports it |
- None required for consent; the project avoids new dependencies (SPEC §15). DOM test tooling would be a new dependency.

## Security Notes

- No API keys in the codebase; `.env.local` is gitignored, but its two variables carry the `NEXT_PUBLIC_` prefix, which inlines referenced values into client bundles (SPEC §12, T8).
- CDN resources are loaded unpinned (`@latest`) and without SRI; network loss blocks face detection.
- `/api/analyze` is unauthenticated and consent-unaware.
