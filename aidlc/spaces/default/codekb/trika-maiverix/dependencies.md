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

Recommendations and catalogue area (verified this run, commit 16c84e5):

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

Analyze and other server area (verified at real-analyze-endpoint scan, commit a80ea8f):

```
app/upload/page.tsx
  → lib/resizeImage.ts      (direct import)
  → lib/qualityMessages.ts  (direct import; FACE_CHECK_MESSAGES, QUALITY_MESSAGES, PhotoQualityReason)
  → lib/cameraCapture.ts    (camera path)
  → lib/consent.ts          (clearConsent, hasConsent)
  → lib/faceCheck.ts        (dynamic import on submit: checkFace, analyzeSkinFromFile)
  → lib/site.ts, app/_components/ConsentGuard.tsx, app/_components/Loader.tsx, next/navigation
  → POST /api/analyze (fetch), sessionStorage['df_analysis'], ['df_skin_analysis'] (write)

app/api/analyze/route.ts → next/server (NextRequest type only)

lib/recommendWhy.ts   → lib/explanationGuard.ts, lib/catalogue.ts, lib/recommendInput.ts (type)
lib/llm/gemini.ts, groq.ts → lib/llm/types.ts   (no other imports)
lib/llm/cache.ts → node:crypto
lib/llm/config.ts, budget.ts → none (config reads process.env)

app/report/page.tsx → lib/site.ts, next/link; reads df_analysis, df_skin_analysis (own local types)
lib/recommendClient.ts → lib/recommendations.ts (types only)
```

Static security constraints on this graph (`__tests__/recommendSecurity.test.ts`): the listed server modules import only relative files and `node:crypto`; no client component or `lib/recommendClient.ts` may reach `lib/llm/`, `app/api/` or the listed server-only lib files; only `lib/llm/config.ts` may read `process.env` or name a key variable. The module list is static, so a new analyze module is covered only if it is added to the test.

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
app/upload/guide/page.tsx → ConsentGuard, next/link
lib/faceCheck.ts → @mediapipe/tasks-vision, browser globals
lib/resizeImage.ts → createImageBitmap, OffscreenCanvas
__tests__/layout.test.ts → lib/site.ts; reads page and component source text (lists app/upload/page.tsx and app/report/page.tsx)
```

No circular imports were found in the area read this run. `lib/recommendInput.ts` is a server-only module that holds `ZONE_CODES`; a client module that needs the zone list cannot import it without breaking the static client-reach rule.

Navigation links: `/` → `/consent`; consent → `/upload/guide`; guide → `/` ("Back"), `/upload`, `/consent`; report → `/recommendations`, `/consent`; recommendations (no analysis) → `/consent`; upload error "Try again" stays on `/upload`, but the next submit redirects to `/consent` once consent has been cleared.

## Change Impact: content page text (About Us)

| Change | Also affects |
|---|---|
| `PAGES.about` text in `lib/pages.ts` | Only the `/about` page; `__tests__/pages.test.ts:31-37` checks the text |
| `COPYRIGHT_OWNER` in `lib/site.ts` | Footer copyright on every page, the About text, `pages.test.ts:34`, `site.test.ts:51-56` |
| `PageSection` type or `ContentPage` markup (list or link support) | All five content pages; `pages.test.ts` joins `body` as strings; `layout.test.ts` and `brand-colors.test.ts` read the `ContentPage` source |
| `CONSENT_NOTICE` in `lib/consent.ts` | The consent page and the Privacy page; `NOTICE_VERSION` exists so a changed notice can require fresh consent |

Import graph of the area: `app/about/page.tsx` and `app/privacy/page.tsx` → `ContentPage`, `lib/pages.ts` (privacy also `next/link`); the rest is in the lists above. No circular imports.

## Change Impact: product image fix (active intent)

| Change | Also affects |
|---|---|
| Extend `productImageSrc` to accept `^https?://` URLs | `__tests__/recommendations.test.ts` may assert the exact return value for a URL with `?`; verify the test still passes |
| Add `images.remotePatterns` to `next.config.ts` | Build only; no test covers it. Must list all 13 external hosts (or use a wildcard) |
| No change to `data/catalogue.json`, `lib/catalogue.ts`, or the route/service layer | Image URLs already flow through; fix is display-layer only |

## Change Impact: analyze endpoint (PLAN A3-A5)

Written before PR #13 delivered this change; kept as prior prose.

| Change | Also affects |
|---|---|
| Add an image field to `ProviderRequest` and both adapters | `__tests__/llmProviders.test.ts` asserts the exact request bodies of both adapters; `lib/recommendService.ts` builds requests without it (keep optional) |
| Make temperature a request field (adapters hard-code 0.2) | Same adapter tests; recommend behaviour must stay at its current value |
| Reuse `lib/readLimited.ts` for the photo | It decodes text and defaults to 32 KB; a byte-oriented reader or a size-checked `formData()` is needed; `readLimited.test.ts` pins the current behaviour |
| New server modules under `lib/` | Add to `NEW_MODULES` and `isServerOnly` in `recommendSecurity.test.ts` to keep the key, env and client-reach checks meaningful |
| Add zod or another dependency | `package.json`, `package-lock.json`, SPEC §15 "zero new dependencies"; the "imports only relative files" test would fail for a listed module that imports it |
| New `lib/contract.ts` (PLAN A1) | `app/report/page.tsx`, `lib/recommendations.ts` and `lib/recommend.ts` each carry their own analysis type today |
| Change the `df_analysis` write order or shape | `app/report/page.tsx:49` and `app/recommendations/page.tsx:28` parse it unguarded; `/api/recommend` rejects `skin_type: null` as `invalid_analysis` |
| Stop clearing consent before the fetch | `lib/consent.ts` semantics ("consent covers one analysis only", comment at `app/upload/page.tsx:201`) and `consent.test.ts` |
| Change the `QUALITY_MESSAGES` text or keys | `__tests__/qualityMessages.test.ts` loops the five reasons and two face errors for non-empty strings |
| Edit `app/upload/page.tsx` or `app/report/page.tsx` | `__tests__/layout.test.ts` reads their source for layout classes; no behavioural test exists |

## Change Impact: recommendations redesign (earlier scan, still accurate for shared files)

| Change | Also affects |
|---|---|
| Page, `ProductCard`, `BudgetSelector` markup | `recommendationsPage.test.ts` scans the page for banned colour classes and inline `style` |
| `image_url` values in the catalogue | Reach the card through the route unchanged; the validator accepts strings |
| New catalogue field other than `image_url`, `time_of_day`, `step_order` | `CatalogueProduct`, the validator (otherwise unchecked) and SPEC §9 |
| Remote image addresses | `next.config.ts` `images.remotePatterns`, plus a new runtime dependency on each host |
| `CARD_CLASS` or `CARD_MAIN_CLASS` | Consent, guide, upload and report pages, and `layout.test.ts` |
| Labels, bands or note text in `lib/recommendations.ts` | `recommendations.test.ts` asserts the exact text |

## Runtime-Only External Resources

- MediaPipe WASM: `cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm`
- BlazeFace TFLite: `storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite`
- FaceLandmarker: `storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`
- Google Fonts (Plus Jakarta Sans, Geist Mono) via `next/font/google` at build time
- Gemini and Groq HTTPS APIs, called from the server only
- **Product image CDNs (13 hosts, currently blocked)**: scdn.speedsize.com, www.cetaphil.in, www.ceraveindia.com, images.ctfassets.net, www.laroche-posay.co.in, theordinary.com, plumgoodness.com, www.dotandkey.com, www.paulaschoice.in, www.cosrx.com, onemg.gumlet.io, images-static.nykaa.com, www.reequil.com

## Planned Dependencies (not yet added)

- `zod` — API contract validation (task A1); not installed as a direct dependency.
- A vision-capable provider for `/api/analyze` (open decision, SPEC §16): Gemini or Groq through the existing adapters is the stated direction in PLAN A3/B4 reuse, but no code selects a vision model yet.

## Security Notes

- No API keys in the codebase; server-only reads in `lib/llm/config.ts`; `.env.example` has the names only. `.env.local` was not opened.
- Photos must stay in memory on the server: no `fs` or database use exists for them today, and the analyze route must not add any.
- CDN resources are loaded unpinned (`@latest`) and without SRI; network loss blocks face detection.
- `/api/analyze` is unauthenticated, consent-unaware (consent is a browser-only check) and has no body size limit or rate limit; `/api/recommend` has a 32 KB body limit and a daily provider-call cap.
- Product image URLs are external brand/retailer CDNs. They are user-visible in the browser network tab; no key or personal data is included in them.
