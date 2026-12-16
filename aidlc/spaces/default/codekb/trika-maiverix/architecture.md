# Architecture — trika-maiverix (Daily Face)

## Architecture Analysis

### System Overview

Single Next.js 16 (App Router) application deployed as one unit. No separate backend service. API routes in `app/api/` run as serverless functions (or Node.js handlers). The browser does significant pre-processing work (face detection, image resize) before the upload reaches the server.

### Architectural Style

Monolithic Next.js App — single deployable, all pages and API routes co-located. Evidence: single `package.json`, single `next.config.ts`, API routes under `app/api/`.

### Component Relationships

```mermaid
flowchart TD
    Browser["Browser (Client)"]
    Landing["LandingPage /\n(boilerplate)"]
    GuidePage["GuidePage\n/upload/guide"]
    UploadPage["UploadPage\n/upload"]
    ReportPage["ReportPage\n/report"]
    AnalyzeAPI["API Route\nPOST /api/analyze"]
    CameraCapture["lib/cameraCapture"]
    FaceCheck["lib/faceCheck\n(MediaPipe FaceDetector)"]
    ResizeImage["lib/resizeImage\n(OffscreenCanvas)"]
    QualityMessages["lib/qualityMessages\n(error strings)"]
    SessionStorage["sessionStorage\ndf_analysis key"]
    ExternalCDN["External CDN/GCS\nMediaPipe WASM + TFLite"]

    Browser --> Landing
    Landing -.-> GuidePage
    Landing -.-> UploadPage
    GuidePage --> UploadPage
    UploadPage --> CameraCapture
    UploadPage --> FaceCheck
    UploadPage --> ResizeImage
    UploadPage --> QualityMessages
    FaceCheck --> ExternalCDN
    UploadPage --> AnalyzeAPI
    UploadPage --> SessionStorage
    SessionStorage --> ReportPage
    ReportPage -.-> GuidePage
```

Text fallback: Browser navigates Guide → Upload (the landing page links nowhere useful yet; `/upload` and `/upload/guide` are directly reachable by URL). Upload page offers camera capture (`lib/cameraCapture`) or file choice, calls lib/faceCheck (lazy-loads MediaPipe from CDN) then lib/resizeImage, then POSTs to /api/analyze. The JSON response is written to sessionStorage by UploadPage. Report page reads sessionStorage to render and links back to the guide page (dotted edges: navigation links with no gate).

### Recommendation Core (lib/, pure, no I/O)

```mermaid
flowchart LR
    Cat["lib/catalogue.ts\nvocabularies, CatalogueProduct, tierForPrice"]
    IM["lib/ingredientMap.ts\nIDs, toIngredientId, LOOK_FOR, AVOID, lookFor, avoid"]
    Data["data/catalogue.json\n44 products"]
    B3["B3 (planned): candidates, score, pickByStep"]
    Con["SPEC section 8 analysis\n(no lib/contract.ts yet)"]
    IM --> Cat
    B3 --> IM
    B3 --> Cat
    B3 -.reads.-> Data
    B3 -.input.-> Con
```

Text fallback: `lib/ingredientMap.ts` imports only `lib/catalogue.ts`. The planned B3 module imports both, takes catalogue products (from `data/catalogue.json`, a bare JSON array, no loader exists) and the section 8 analysis (no shared type yet), and returns products per step. All of it is pure TypeScript with no React or Next imports; `/api/recommend` (B4) is the only planned caller.

### Data Flow

1. User lands on /upload/guide — static instructions, including the sentence "Your photo is used only for analysis and is not stored after this session." (`app/upload/guide/page.tsx:42-44`).
2. User picks a file or opens the camera; both paths end in `handleFile` (`app/upload/page.tsx:36`), which validates size (≤10 MB) and creates a local object URL for preview.
3. On submit (`handleSubmit`, line 97): `checkFace` (MediaPipe, lazy import) validates face count. If ok: `resizeImage` scales to 1024 px max.
4. `fetch POST /api/analyze` with `multipart/form-data` containing the resized JPEG blob.
5. API route returns JSON matching the section 8 contract. Response stored in `sessionStorage['df_analysis']` (`app/upload/page.tsx:134`), written before the `usable` check, so unusable-photo results persist too.
6. If `photo_quality.usable` is true, router pushes to /report.
7. /report reads `df_analysis` (`app/report/page.tsx:27`) and renders skin type, concerns, severity badges, sensitivity flags, disclaimer (lines 108-110), and optional dermatologist banner. With empty sessionStorage it shows "No analysis found" — the only guarded page.

### Key Design Decisions

| Decision | Rationale |
|---|---|
| Client-side face check before upload | Saves server round-trip for obviously bad photos; lighter FaceDetector chosen over FaceLandmarker |
| Client-side resize (OffscreenCanvas) | Reduces upload payload; works in modern mobile browsers |
| sessionStorage for analysis hand-off | Stateless by default; avoids URL length limits and server state |
| MediaPipe lazy-imported on submit | Avoids bundling ~8 MB WASM at build time |
| API route stub with `?fail=quality` | Allows full flow to run before real vision AI is integrated |
| Singleton MediaPipe detector | Acceptable for single-user browser context; ponytail comment marks it |

### Consent Hook Points (for the photo-consent-page intent)

Written at commit dde73a9, before `lib/consent.ts` existed (the pure helper is there now; page wiring was not re-checked this run). At that time no consent logic existed. There is no gating between any pages. Natural hook points:

- New `app/consent/page.tsx`: client component in the existing Tailwind, `max-w-sm` layout style (as `app/upload/guide/page.tsx`), `data-testid` on controls, dark-mode `dark:` pairs on buttons.
- A consent flag in `sessionStorage`, matching the `df_analysis` pattern. `sessionStorage` is browser-only, so the check must be in a client component or effect, never a server component.
- Guard in `app/upload/guide/page.tsx` (a server component with no client logic today) and in `app/upload/page.tsx`, the real capture and upload boundary: `handleOpenCamera` (line 55; `getUserMedia` is itself a capture of personal data), the file chooser, and `handleSubmit` (line 97).
- Entry links to re-point at `/consent`: landing CTA (`app/page.tsx`), guide "Back" link (to `/`), and report "Start over" / "Analyse another photo" links (to `/upload/guide`), which bypass consent unless consent is remembered or gated.
- Server side: `/api/analyze` has no consent check, so consent would be client-side only; a server-side record or header would need a new contract.

### Improvement Opportunities

- Replace sessionStorage hand-off with URL param or server-side session for resilience to direct navigation.
- Add CDN fallback or local copy of MediaPipe WASM for offline/poor-network scenarios; pin the `@latest` CDN URL.
- Add zod validation of API response in the client (task A1).
- Introduce a consent gate before /upload/guide (task C1).
- Move the `df_analysis` write after the `usable` check so unusable photos do not persist analysis data.

## Interaction Diagrams

### Recommendation Selection (planned, SPEC section 10 steps 1 to 5)

```mermaid
sequenceDiagram
    participant R as /api/recommend (B4, planned)
    participant M as B3 matching (planned)
    participant I as lib/ingredientMap
    participant C as catalogue products
    R->>M: analysis + budget_tier
    M->>I: lookFor(concerns), avoid(concerns, flags)
    I-->>M: sorted IngredientId lists
    M->>C: candidates by skin_type, avoid (via toIngredientId), tier
    M->>M: score by severity weight and key_ingredients
    M-->>R: top product per step (treatment 1 to 2)
```

Text fallback: the route passes the analysis and optional budget tier to the matching functions. They ask `lookFor` and `avoid` for ingredient IDs, filter catalogue products by skin type, avoid list (ingredient names normalised with `toIngredientId`) and tier, score the rest, and return the best product per step. Only those products go on to the LLM for explanations. Steps 1 to 2 exist today; B3 and B4 do not.

### Photo Upload and Analysis Flow (current, no consent)

```mermaid
sequenceDiagram
    participant U as User
    participant UP as UploadPage
    participant FC as lib/faceCheck
    participant CDN as MediaPipe CDN
    participant RI as lib/resizeImage
    participant API as /api/analyze
    participant SS as sessionStorage
    participant RP as ReportPage

    U->>UP: selects file or opens camera
    UP->>UP: handleFile, validate size ≤10 MB
    UP->>FC: checkFace(file) [lazy import]
    FC->>CDN: load WASM + TFLite model (first call)
    CDN-->>FC: model ready
    FC-->>UP: {ok: true} or {ok: false, reason}
    alt face check fails
        UP->>U: show FACE_CHECK_MESSAGES[reason]
    else face ok
        UP->>RI: resizeImage(file, 1024)
        RI-->>UP: Blob (JPEG ≤1024px)
        UP->>API: POST /api/analyze (multipart)
        API-->>UP: JSON (section 8 contract)
        UP->>SS: setItem('df_analysis', JSON)
        alt photo_quality.usable false
            UP->>U: show QUALITY_MESSAGES[reason]
        else usable
            UP->>RP: router.push('/report')
            RP->>SS: getItem('df_analysis')
            RP->>U: render skin report
        end
    end
```

Text fallback: User selects a file or opens the camera → UploadPage validates size → calls checkFace (lazy-loading MediaPipe from CDN on first call) → if face ok, resizes image → POSTs to /api/analyze → stores result in sessionStorage → navigates to /report which reads sessionStorage and renders the report. Any failure at face-check or quality-check shows an inline error with retry. No step checks consent.
