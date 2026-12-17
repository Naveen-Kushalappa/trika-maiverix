# Architecture — trika-maiverix (Daily Face)

## Architecture Analysis

> Staleness note (c1e709a): the upload page and cameraCapture module were re-read in full this run. Statements about `/api/analyze` being a stub and the report and provider-layer details predate PR #13 and PR #14. The camera-switch-fix run adds a new section on the camera capture flow.

### System Overview

Single Next.js 16 (App Router) application deployed as one unit. No separate backend service. API routes in `app/api/` run as serverless functions (or Node.js handlers). The browser does significant pre-processing work (face detection, skin-landmark read, image resize) before the upload reaches the server. Two routes exist: `POST /api/analyze` (real since PR #13) and `POST /api/recommend` (real, with a Gemini then Groq provider layer).

### Architectural Style

Monolithic Next.js App — single deployable, all pages and API routes co-located. Evidence: single `package.json`, single `next.config.ts`, API routes under `app/api/`.

### Component Relationships

```mermaid
flowchart TD
    Browser["Browser (Client)"]
    Layout["RootLayout\n(SiteHeader + SiteFooter)"]
    Landing["LandingPage /\n(hero + How it works)"]
    SiteCfg["lib/site.ts\nNAV/FOOTER links, steps, layout classes"]
    Consent["ConsentPage\n/consent"]
    GuidePage["GuidePage\n/upload/guide"]
    UploadPage["UploadPage\n/upload"]
    ReportPage["ReportPage\n/report"]
    RecPage["RecommendationsPage\n/recommendations"]
    AnalyzeAPI["API Route\nPOST /api/analyze (real since PR #13)"]
    RecommendAPI["API Route\nPOST /api/recommend"]
    Providers["lib/llm/\nGemini, Groq, budget, config"]
    CameraCapture["lib/cameraCapture\nopenCamera (facingMode: environment — BUG)"]
    FaceCheck["lib/faceCheck\n(MediaPipe)"]
    ResizeImage["lib/resizeImage\n(OffscreenCanvas)"]
    QualityMessages["lib/qualityMessages\n(error strings)"]
    SessionStorage["sessionStorage\ndf_analysis, df_skin_analysis"]
    ExternalCDN["External CDN/GCS\nMediaPipe WASM + models"]
    ProductImage["ProductImage\n(next/image or SVG drawing)"]
    CatalogueJSON["data/catalogue.json\n63 products, 26 with https:// image_url"]
    ImageHosts["External Image Hosts\n13 brand/CDN domains"]

    Browser --> Landing
    Layout --> SiteCfg
    Landing --> SiteCfg
    Layout --> Landing
    Layout --> Consent
    Landing --> Consent
    Consent --> GuidePage
    GuidePage --> UploadPage
    UploadPage --> CameraCapture
    UploadPage --> FaceCheck
    UploadPage --> ResizeImage
    UploadPage --> QualityMessages
    FaceCheck --> ExternalCDN
    UploadPage --> AnalyzeAPI
    UploadPage --> SessionStorage
    SessionStorage --> ReportPage
    SessionStorage --> RecPage
    ReportPage --> RecPage
    RecPage --> RecommendAPI
    RecommendAPI --> Providers
    RecommendAPI --> CatalogueJSON
    RecPage --> ProductImage
    ProductImage -.->|"image_url (https://) — blocked by IN_APP_PATH guard"| ImageHosts
    ReportPage -.-> Consent
    RecPage -.-> Consent
```

Text fallback: RootLayout wraps every page with SiteHeader and SiteFooter. Landing `/` links to `/consent`. Consent leads to Guide, Guide to Upload. Upload page offers camera capture or file choice; the camera path calls `lib/cameraCapture.openCamera`, which always requests `facingMode: 'environment'` (rear camera), locking mobile users to the back camera with no flip option. The file path is unrestricted. After capture, the page calls `lib/faceCheck`, then `lib/resizeImage`, then POSTs to `/api/analyze`. UploadPage writes the JSON response to sessionStorage. The report page reads it, links to the recommendations page. The recommendations page reads the same key, posts it to `/api/recommend` (which reads `catalogue.json`), and renders `ProductCard`. Each card renders `ProductImage`, which calls `productImageSrc`. That function currently returns `null` for all absolute `https://` URLs, causing the generic SVG drawing to show instead.

### Camera Capture Flow (re-analyzed at c1e709a, 2026-12-17)

**Root cause of the camera-switch bug**: `lib/cameraCapture.ts` `openCamera` hard-codes `facingMode: 'environment'`.

```mermaid
flowchart TD
    A["User taps 'Open Camera' (btn-open-camera)"]
    B["handleOpenCamera — requires consent"]
    C["setStatus: camera — video element mounts"]
    D["openCamera(videoRef.current)"]
    E["getUserMedia({ video: { facingMode: 'environment' }, audio: false })"]
    F["Rear camera only — OS flip button suppressed"]
    G["Viewfinder: Take Photo + Cancel buttons only"]
    H["No flip-camera button"]

    A --> B --> C --> D --> E --> F --> G
    G --> H
```

Text fallback: the user opens the camera; the page calls `openCamera`, which calls `getUserMedia` with `facingMode: 'environment'`; the OS gives the rear camera stream and suppresses its own camera-flip UI; the viewfinder renders with only Take Photo and Cancel — no way to switch to the front camera.

**Fix paths**:

```mermaid
flowchart LR
    Current["Current: facingMode: 'environment' (hard-coded)"]
    Fix1["Option A: Remove facingMode constraint — OS offers choice"]
    Fix2["Option B: Change to facingMode: 'user' — front camera default (selfie app)"]
    Fix3["Option C: Add facingMode state + Flip button in viewfinder"]

    Current --> Fix1
    Current --> Fix2
    Current --> Fix3
```

Text fallback: three options — remove the constraint (OS decides), change to front camera default (matches the selfie use-case), or add a flip toggle with state in the upload page.

### Analyze Endpoint Integration Points (real-analyze-endpoint scan, 2026-12-17)

Verified at commit a80ea8f. Nothing of A1, A3, A4 or A5 exists yet.

- **Stub**: `app/api/analyze/route.ts:28-34` returns a hardcoded §8 object plus `summary` after an 800 ms sleep; `?fail=quality` returns the `too_dark` failure. No body read, no error envelope, no try/catch, no test.
- **Request shape**: the upload page sends `FormData` with one field `front` (resized JPEG, file name `front.jpg`; `app/upload/page.tsx:285`). `left` and `right` are never sent.
- **Client order** (updated at c1e709a): consent check, `checkFace` (browser, US-3 AC1), `analyzeSkinFromFile` (browser, optional, writes `df_skin_analysis`), `resizeImage` (1024 px, JPEG 0.92), then `sendPhoto` which checks `REPORT_SOURCE` (browser-only mode bypass), then `fetch POST /api/analyze` with a 22 s client timeout (`ANALYZE_CLIENT_TIMEOUT_MS`), delegates outcome to `decideAnalyzeOutcome`. Consent is now cleared only after the server responds.
- **Client failure handling today** (updated at c1e709a): `decideAnalyzeOutcome` returns `{ action: 'report' | 'retake' | 'retry' | 'general', message, clearConsent }`. The upload page sets `errorKind` from the action, so the error panel offers the right button. A `'retry'` error keeps the same resized photo in `resizedRef.current` for a consent-safe resend via `handleRetry`.
- **Provider layer reuse**: reuse readiness notes from the earlier scan remain valid.

### Recommendations Wiring (delivered by B4; image display refreshed 2026-12-17)

SPEC §7 and §10 design: rules pick, AI explains. The page posts the stored analysis and the budget choice to `POST /api/recommend`; the route cleans the body (`lib/recommendInput.ts`), picks with `lib/recommend.ts`, asks Gemini then Groq for the `why` sentences inside one 4.5 s deadline, checks them with the explanation guard, and falls back to template sentences. The earlier mock (`lib/mockRecommend.ts`) no longer exists.

```mermaid
flowchart TD
    SS["sessionStorage df_analysis"]
    RecPage["RecommendationsPage"]
    Client["lib/recommendClient.ts\nfetch wrapper, RecommendError"]
    Route["app/api/recommend/route.ts"]
    Service["lib/recommendService.ts\nhandleRecommend"]
    Input["lib/recommendInput.ts\nclean body"]
    Rules["lib/recommend.ts\ncandidates, score, pickByStep"]
    Why["lib/recommendWhy.ts\nprompt, parse, template"]
    LLM["lib/llm/\nGemini then Groq"]
    Guard["lib/explanationGuard.ts"]
    Data["data/catalogue.json\n63 products, 26 with image_url"]
    Card["ProductCard"]
    PImg["ProductImage\nproductImageSrc → null for https://"]

    SS --> RecPage
    RecPage --> Client
    Client --> Route
    Route --> Service
    Service --> Input
    Service --> Rules
    Service --> Why
    Service --> LLM
    Why --> Guard
    Rules --> Data
    RecPage --> Card
    Card --> PImg
```

Text fallback: page -> client wrapper -> route -> service; the service validates, picks products with pure code, asks the providers in order for sentences about those products only, checks them, and answers with products plus `why`. Each product card renders ProductImage, which calls `productImageSrc`. Because all 26 `image_url` values in the catalogue are absolute `https://` URLs and `productImageSrc` only accepts in-app paths, the function returns null and the generic SVG drawing is shown instead.

### Product Image Display (product-image-fix scan, 2026-12-17)

**Current broken flow:**
1. `data/catalogue.json` stores `image_url` as an absolute `https://` URL for 26 of 63 products.
2. The route spreads the full `CatalogueProduct` into the response (`{ ...product, why }`), so `image_url` reaches the client unchanged.
3. `RecommendationsPage` renders `ProductCard` for each product.
4. `ProductCard` renders `ProductImage`, passing the full product.
5. `ProductImage` calls `productImageSrc(product)` from `lib/recommendations.ts`.
6. `productImageSrc` checks `IN_APP_PATH = /^\/(?![/\\])[^\s?]*$/`. All absolute `https://` URLs fail this test; `null` is returned.
7. `ProductImage` renders the generic SVG drawing instead of the photo.

**Fix scope (minimal):**
- `lib/recommendations.ts` — `productImageSrc`: also return the url when it matches `^https?://`.
- `next.config.ts` — add `images.remotePatterns` entries for each of the 13 external hosts.

### Data Flow

1. User lands on /upload/guide — static instructions.
2. User picks a file or opens the camera; camera path calls `openCamera` (rear camera only — bug); both paths end in `handleFile`, which validates size (≤10 MB) and creates a local object URL for preview.
3. On submit (`handleSubmit`): `checkFace` (MediaPipe, lazy) validates face count; `analyzeSkinFromFile` runs the landmark read (non-fatal); `resizeImage` scales to 1024 px max.
4. `sendPhoto` checks `REPORT_SOURCE`; if browser mode, stores result directly; otherwise `fetch POST /api/analyze` with a 22 s client timeout. Consent is cleared only after the server responds.
5. API route returns JSON matching the section 8 contract. The upload page stores the response in `sessionStorage['df_analysis']`.
6. If `photo_quality.usable` is true, router pushes to /report; otherwise an inline error with the appropriate action button.
7. /report reads both keys and renders skin type, concerns, severity badges, sensitivity flags, summary, disclaimer and an optional dermatologist banner.
8. "See product recommendations" leads to /recommendations, which reads `df_analysis` again and requests products for the chosen budget from `/api/recommend`.
9. The route spreads the full catalogue entry (including `image_url`) into each product in the response. `ProductCard` renders `ProductImage`, which currently shows the generic drawing for all 26 products with external URLs.

### Key Design Decisions

| Decision | Rationale |
|---|---|
| Client-side face check before upload | Saves server round-trip for obviously bad photos; lighter FaceDetector chosen over FaceLandmarker |
| Client-side resize (OffscreenCanvas) | Reduces upload payload; works in modern mobile browsers |
| sessionStorage for analysis hand-off | Stateless by default; avoids URL length limits and server state |
| MediaPipe lazy-imported on submit | Avoids bundling ~8 MB WASM at build time |
| `facingMode: 'environment'` in openCamera | Original design for a skin analysis app assumed a rear-camera selfie; the intent report shows users expect to switch to front camera |
| Singleton MediaPipe detector | Acceptable for single-user browser context; ponytail comment marks it |
| Provider layer on plain `fetch`, fixed error kinds, injected deps | No SDK dependency (SPEC §15); adapters never throw or leak raw error text |
| `productImageSrc` accepts only in-app paths | Original design assumed photos would live in `public/`; the updated catalogue uses external brand CDN URLs, which the guard rejects |

### Layout and Styling Conventions

- `app/layout.tsx` is the only shell. Styling: Tailwind v4 utilities only. Brand tokens live in `app/globals.css` and change by themselves in dark mode through `prefers-color-scheme`.
- Routes and links: `/` -> `/consent` -> `/upload/guide` -> `/upload` -> `/report` -> `/recommendations`.
- Next 16 `cacheComponents: true` (and `partialPrefetching`): `Copyright.tsx` uses `'use cache'` + `cacheLife('days')` and is wrapped in `Suspense`.

### Content Pages (footer-menu-steps; re-verified at b1238a8)

`/faq`, `/about`, `/terms`, `/disclaimer`, `/privacy` are thin server pages rendering `ContentPage` with data from `lib/pages.ts` (`PAGES`).

```mermaid
flowchart LR
    Consent["lib/consent.ts\nCONSENT_NOTICE"]
    Site["lib/site.ts\nCOPYRIGHT_OWNER, DISCLAIMER"]
    Pages["lib/pages.ts\nPAGES"]
    Routes["app/about, app/privacy\nand three more pages"]
    Shell["ContentPage"]
    Consent --> Pages
    Site --> Pages
    Pages --> Routes
    Routes --> Shell
```

Text fallback: shared sentences from `lib/consent.ts` and `lib/site.ts` feed the page text in `lib/pages.ts`; each route passes its entry to `ContentPage`, which renders it.

### Improvement Opportunities

- Fix `lib/cameraCapture.ts` `openCamera` to allow front/rear camera selection — either remove the `facingMode` constraint, default to `'user'` (front camera, more natural for a selfie skin analysis app), or accept a `facingMode` parameter with a UI toggle in the upload page. The existing test must be updated.
- Replace sessionStorage hand-off with URL param or server-side session for resilience to direct navigation.
- Add CDN fallback or local copy of MediaPipe WASM for offline/poor-network scenarios; pin the `@latest` CDN URL.
- Fix `productImageSrc` to accept absolute `https://` URLs and add `images.remotePatterns` to `next.config.ts` (product-image-fix intent).
- Use `needsDermatologistBanner` on the report page as well, so both pages follow the same safety rule.

## Interaction Diagrams

### Photo Upload and Analysis Flow (current, updated at c1e709a)

Consent is enforced by `ConsentGuard` before this flow starts.

```mermaid
sequenceDiagram
    participant U as User
    participant UP as UploadPage
    participant CC as lib/cameraCapture (facingMode: environment)
    participant FC as lib/faceCheck
    participant RI as lib/resizeImage
    participant AO as lib/analyzeOutcome
    participant API as /api/analyze
    participant SS as sessionStorage
    participant RP as ReportPage

    U->>UP: taps Open Camera
    UP->>CC: openCamera(videoEl)
    CC->>CC: getUserMedia({video:{facingMode:'environment'}})
    note over CC: Rear camera locked; no flip button
    CC-->>UP: MediaStream (rear camera)
    UP->>U: viewfinder with Take Photo + Cancel only
    U->>UP: Take Photo
    UP->>UP: captureFrame → handleFile → preview

    U->>UP: Analyse my skin
    UP->>FC: checkFace(file) [lazy import]
    FC-->>UP: ok or reason
    alt face check fails
        UP->>U: show FACE_CHECK_MESSAGES[reason]
    else face ok
        UP->>FC: analyzeSkinFromFile(file) [non-fatal]
        UP->>RI: resizeImage(file, 1024)
        RI-->>UP: JPEG blob
        UP->>API: POST multipart field front (22s timeout)
        alt timeout or network error
            UP->>AO: decideAnalyzeOutcome({kind:timeout|network})
            AO-->>UP: action:retry, message
            UP->>U: show retry button
        else response not ok
            UP->>AO: decideAnalyzeOutcome({kind:response, status, body})
            AO-->>UP: action, message, clearConsent?
            UP->>U: show retake or retry button
        else response ok, photo_quality.usable
            API-->>UP: JSON section 8
            UP->>AO: decideAnalyzeOutcome({kind:response, status:200, body})
            AO-->>UP: action:report, clearConsent:true
            UP->>SS: setItem df_analysis
            UP->>RP: router.push('/report')
            RP->>SS: getItem df_analysis
            RP->>U: render skin report
        end
    end
```

Text fallback: the user opens the camera — rear camera locked, no flip option. The user captures a photo, submits; the page checks faces in the browser, reads skin landmarks, resizes to 1024 px, and posts the JPEG as `front`. The outcome decision delegates to `lib/analyzeOutcome`. Consent is cleared only after the server responds. A retry keeps the resized blob for a consent-safe resend. A successful answer opens the report.

### Recommendations Page (current, real route)

```mermaid
sequenceDiagram
    participant U as User
    participant RC as RecommendationsPage
    participant SS as sessionStorage
    participant CL as lib/recommendClient
    participant API as /api/recommend
    participant PI as ProductImage

    U->>RC: opens /recommendations
    RC->>SS: getItem df_analysis
    alt no analysis
        RC->>U: No analysis found, link to /consent
    else analysis found
        RC->>CL: getRecommendations(analysis, choice)
        CL->>API: POST analysis and budget_tier
        alt request fails
            API-->>CL: error envelope or network failure
            CL-->>RC: RecommendError (status, code)
            RC->>U: error text and Try again
        else products returned
            API-->>RC: products with why (including image_url from catalogue)
            RC->>PI: productImageSrc(product)
            PI-->>RC: null (all https:// URLs rejected by IN_APP_PATH guard)
            RC->>U: cards with generic SVG drawings (no photos)
        end
        U->>RC: picks another budget
        RC->>CL: getRecommendations(analysis, new choice)
    end
```

Text fallback: the page reads the analysis, asks the route for products, renders cards. `ProductImage` calls `productImageSrc`, which returns null for all absolute `https://` URLs — so the generic SVG drawing renders instead of the product photo.

### Recommendation Service Flow (delivered, B4)

```mermaid
sequenceDiagram
    participant API as /api/recommend route
    participant S as handleRecommend
    participant I as recommendInput
    participant R as lib/recommend
    participant C as cache and budget
    participant G as Gemini
    participant Q as Groq
    participant W as recommendWhy and guard

    API->>S: body (readLimited, 32 KB) and startedAt
    S->>I: parse and clean body
    I-->>S: analysis, budgetTier or error code
    S->>R: candidates, pickByStep
    S->>C: cache lookup, kill switch, daily cap
    alt hit or disabled or capped
        S-->>API: cache or template sentences
    else call providers
        S->>G: generateJson (limit 2500 ms)
        alt Gemini fails or answer unusable
            S->>Q: generateJson (limit 1500 ms, needs 500 ms left)
        end
        S->>W: read answer, guard each sentence
        S-->>API: products with why, template for any gap
    end
```

Text fallback: the route reads the body with a size limit; the service cleans it, picks products with pure code, serves from the cache or template if the cache hits, the kill switch is on or the cap is spent, otherwise asks Gemini then Groq within one 4.5 s deadline, keeps only valid sentences and fills gaps with templates.
