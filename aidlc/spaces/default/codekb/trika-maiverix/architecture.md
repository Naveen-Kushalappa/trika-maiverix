# Architecture — trika-maiverix (Daily Face)

## Architecture Analysis

### System Overview

Single Next.js 16 (App Router) application deployed as one unit. No separate backend service. API routes in `app/api/` run as serverless functions (or Node.js handlers). The browser does significant pre-processing work (camera capture, face detection, image resize) before the upload reaches the server.

The `lib/` folder is the pure-logic layer: framework-free TypeScript modules with no React or Next.js imports, each paired with a `node:test` file in `__tests__/`. The planned recommendation rules (SPEC.md §10, tasks B2/B3) are designed to live in this layer so they can be tested without AI or a browser; the concern → ingredient map (`lib/ingredientMap.ts`, task B2) is the first of them and does not exist yet.

### Architectural Style

Monolithic Next.js App — single deployable, all pages and API routes co-located. Evidence: single `package.json`, single `next.config.ts`, API routes under `app/api/`.

Within it, a two-layer split: UI and route handlers in `app/`, pure helpers in `lib/`. Evidence (re-verified at dde73a9): no file in `lib/` imports `react` or `next/*`; `lib/qualityMessages.ts` has no imports at all; `lib/cameraCapture.ts` guards browser globals so it is safe to import under SSR and Node.

### Component Relationships

```mermaid
flowchart TD
    Browser["Browser (Client)"]
    GuidePage["GuidePage\n/upload/guide"]
    UploadPage["UploadPage\n/upload"]
    ReportPage["ReportPage\n/report"]
    AnalyzeAPI["API Route\nPOST /api/analyze"]
    CameraCapture["lib/cameraCapture\n(getUserMedia + OffscreenCanvas)"]
    FaceCheck["lib/faceCheck\n(MediaPipe FaceDetector)"]
    ResizeImage["lib/resizeImage\n(OffscreenCanvas)"]
    QualityMessages["lib/qualityMessages\n(error strings)"]
    SessionStorage["sessionStorage\ndf_analysis key"]
    ExternalCDN["External CDN/GCS\nMediaPipe WASM + TFLite"]

    Browser --> GuidePage
    GuidePage --> UploadPage
    UploadPage --> CameraCapture
    UploadPage --> FaceCheck
    UploadPage --> ResizeImage
    UploadPage --> QualityMessages
    FaceCheck --> ExternalCDN
    UploadPage --> AnalyzeAPI
    AnalyzeAPI --> SessionStorage
    SessionStorage --> ReportPage
```

Text fallback: Browser navigates Guide → Upload. Upload page either takes a file or captures a camera frame through lib/cameraCapture, calls lib/faceCheck (which lazy-loads MediaPipe from CDN) then lib/resizeImage, then POSTs to /api/analyze. The JSON response is stored in sessionStorage. Report page reads sessionStorage to render.

### Planned Recommendation Layer (SPEC.md §9–§11, not yet implemented)

```mermaid
flowchart LR
    Analysis["Analysis JSON\n(SPEC.md section 8)"]
    IngredientMap["lib/ingredientMap\n(task B2, planned)"]
    Rules["Recommendation rules\n(task B3, planned)"]
    Catalogue["catalogue.json\n(SPEC.md section 9, planned)"]
    RecommendAPI["POST /api/recommend\n(task B4, planned)"]
    LLM["LLM\n(explanations only)"]

    Analysis --> RecommendAPI
    RecommendAPI --> Rules
    Rules --> IngredientMap
    Rules --> Catalogue
    RecommendAPI --> LLM
```

Text fallback: /api/recommend (planned) receives the section 8 analysis and an optional budget tier, runs the pure recommendation rules, which read the concern → ingredient map and the static catalogue, then sends only the chosen products to the LLM for "why" text. None of these boxes exist in code at dde73a9.

The map sits at the bottom of this chain: it depends on nothing but the §8 concern vocabulary and a canonical ingredient ID vocabulary that the catalogue must share. Both vocabularies are only in SPEC.md today; neither is a TypeScript type yet (zod contract task A1 is not started, and `app/report/page.tsx` types `Concern.type` as plain `string`).

### Data Flow

1. User lands on /upload/guide — static instructions.
2. User picks a file or opens the camera. `handleFileChange` validates size (≤10 MB) and creates a local object URL for preview; the camera path uses `openCamera` / `captureFrame` / `stopStream` from lib/cameraCapture.
3. On submit: `checkFace` (MediaPipe, lazy import) validates face count. If ok: `resizeImage` (OffscreenCanvas) scales to 1024 px max.
4. `fetch POST /api/analyze` with `multipart/form-data` containing the resized JPEG blob.
5. API route returns JSON matching the section 8 contract. Response stored in `sessionStorage['df_analysis']`.
6. If `photo_quality.usable` is true, router pushes to /report.
7. /report reads sessionStorage and renders skin type, concerns, severity badges, sensitivity flags, disclaimer, and optional dermatologist banner.
8. (Planned, SPEC.md §10) The analysis's `concerns[].type` values are mapped through the ingredient map to look-for and avoid ingredient sets; `sensitivity_flags` containing `redness` or `irritation` adds `fragrance` to avoid; catalogue products are filtered and scored against those sets.

### Key Design Decisions

| Decision | Rationale |
|---|---|
| Client-side face check before upload | Saves server round-trip for obviously bad photos; lighter FaceDetector chosen over FaceLandmarker |
| Client-side resize (OffscreenCanvas) | Reduces upload payload; works in modern mobile browsers |
| sessionStorage for analysis hand-off | Stateless by default; avoids URL length limits and server state |
| MediaPipe lazy-imported on submit | Avoids bundling ~8 MB WASM at build time |
| API route stub with `?fail=quality` | Allows full flow to run before real vision AI is integrated |
| Singleton MediaPipe detector | Acceptable for single-user browser context; ponytail comment marks it |
| Pure `lib/` modules with spec-keyed `Record` constants | `lib/qualityMessages.ts` keys copy by spec §8 reason codes so non-developers can edit strings and tests can loop over the spec values; the same shape fits a concern-keyed ingredient map |
| "Rules pick, AI explains" (SPEC.md §7) | Product selection, including the ingredient map, is deterministic code; SPEC.md §10 states steps 1–5 are pure, unit-testable functions |

### Improvement Opportunities

- Replace sessionStorage hand-off with URL param or server-side session for resilience to direct navigation.
- Add CDN fallback or local copy of MediaPipe WASM for offline/poor-network scenarios.
- Add zod validation of API response in the client (task A1).
- Introduce a consent gate before /upload/guide (task C1).
- Define the §8 concern vocabulary once as a TypeScript union (or zod enum) shared by the ingredient map, the report page and the future contract validation, instead of each consumer re-declaring it.
- Fix a single canonical ingredient ID vocabulary (snake_case, as in the §9 catalogue example) before the catalogue is written, so the map's IDs and the catalogue's `all_ingredients` compare by exact string.

## Interaction Diagrams

### Photo Upload and Analysis Flow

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

    U->>UP: selects file
    UP->>UP: validate size ≤10 MB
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

Text fallback: User selects file → UploadPage validates size → calls checkFace (lazy-loading MediaPipe from CDN on first call) → if face ok, resizes image → POSTs to /api/analyze → stores result in sessionStorage → navigates to /report which reads sessionStorage and renders the report. Any failure at face-check or quality-check shows an inline error with retry.

### Camera Capture Flow

```mermaid
sequenceDiagram
    participant U as User
    participant UP as UploadPage
    participant CC as lib/cameraCapture
    participant MD as navigator.mediaDevices

    UP->>CC: isCameraSupported()
    CC-->>UP: true or false
    U->>UP: opens camera
    UP->>CC: openCamera(videoEl)
    CC->>MD: getUserMedia(video facingMode environment, audio false)
    alt permission denied
        MD-->>CC: reject NotAllowedError
        CC-->>UP: rejection propagates
    else granted
        MD-->>CC: MediaStream
        CC-->>UP: stream (attached to videoEl, playing)
        U->>UP: takes photo
        UP->>CC: captureFrame(videoEl)
        CC-->>UP: JPEG Blob (quality 0.92)
        UP->>CC: stopStream(stream)
    end
```

Text fallback: UploadPage checks camera support, then openCamera requests the rear camera without audio and attaches the stream to a video element. A permission error is not caught inside the module and reaches the page. On capture, captureFrame draws the current frame to an OffscreenCanvas (falling back to 640×480 when the video reports zero size) and returns a JPEG Blob; stopStream stops every track. The captured Blob then follows the upload flow above.

### Planned Recommendation Flow (SPEC.md §10; not implemented)

```mermaid
sequenceDiagram
    participant API as /api/recommend (planned)
    participant R as Rules (task B3, planned)
    participant IM as lib/ingredientMap (task B2, planned)
    participant C as catalogue.json (planned)
    participant L as LLM

    API->>R: analysis, budget_tier
    R->>IM: look-for and avoid IDs per concern type
    IM-->>R: ingredient ID sets
    R->>R: union look-for; union avoid, add fragrance if sensitivity_flags has redness or irritation
    R->>C: read products
    R->>R: filter by skin_type, avoid, tier; score; pick top per step (sunscreen always)
    R-->>API: chosen products
    API->>L: chosen products + analysis only
    L-->>API: why text per product
```

Text fallback: the planned /api/recommend passes the analysis to the pure rules; the rules ask the ingredient map for look-for and avoid ingredient IDs for each concern, take unions, add fragrance to avoid when sensitivity flags include redness or irritation, filter and score catalogue products, pick the top product per step with sunscreen always present, and only then call the LLM to write explanations for the chosen products.
