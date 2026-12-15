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
    GuidePage["GuidePage\n/upload/guide"]
    UploadPage["UploadPage\n/upload"]
    ReportPage["ReportPage\n/report"]
    AnalyzeAPI["API Route\nPOST /api/analyze"]
    FaceCheck["lib/faceCheck\n(MediaPipe FaceDetector)"]
    ResizeImage["lib/resizeImage\n(OffscreenCanvas)"]
    QualityMessages["lib/qualityMessages\n(error strings)"]
    SessionStorage["sessionStorage\ndf_analysis key"]
    ExternalCDN["External CDN/GCS\nMediaPipe WASM + TFLite"]

    Browser --> GuidePage
    GuidePage --> UploadPage
    UploadPage --> FaceCheck
    UploadPage --> ResizeImage
    UploadPage --> QualityMessages
    FaceCheck --> ExternalCDN
    UploadPage --> AnalyzeAPI
    AnalyzeAPI --> SessionStorage
    SessionStorage --> ReportPage
```

Text fallback: Browser navigates Guide → Upload. Upload page calls lib/faceCheck (which lazy-loads MediaPipe from CDN) then lib/resizeImage, then POSTs to /api/analyze. The JSON response is stored in sessionStorage. Report page reads sessionStorage to render.

### Data Flow

1. User lands on /upload/guide — static instructions.
2. User picks a file (or will pick camera — intent of this AI-DLC run). `handleFileChange` validates size (≤10 MB) and creates a local object URL for preview.
3. On submit: `checkFace` (MediaPipe, lazy import) validates face count. If ok: `resizeImage` (OffscreenCanvas) scales to 1024 px max.
4. `fetch POST /api/analyze` with `multipart/form-data` containing the resized JPEG blob.
5. API route returns JSON matching the section 8 contract. Response stored in `sessionStorage['df_analysis']`.
6. If `photo_quality.usable` is true, router pushes to /report.
7. /report reads sessionStorage and renders skin type, concerns, severity badges, sensitivity flags, disclaimer, and optional dermatologist banner.

### Key Design Decisions

| Decision | Rationale |
|---|---|
| Client-side face check before upload | Saves server round-trip for obviously bad photos; lighter FaceDetector chosen over FaceLandmarker |
| Client-side resize (OffscreenCanvas) | Reduces upload payload; works in modern mobile browsers |
| sessionStorage for analysis hand-off | Stateless by default; avoids URL length limits and server state |
| MediaPipe lazy-imported on submit | Avoids bundling ~8 MB WASM at build time |
| API route stub with `?fail=quality` | Allows full flow to run before real vision AI is integrated |
| Singleton MediaPipe detector | Acceptable for single-user browser context; ponytail comment marks it |

### Improvement Opportunities

- Replace sessionStorage hand-off with URL param or server-side session for resilience to direct navigation.
- Add CDN fallback or local copy of MediaPipe WASM for offline/poor-network scenarios.
- Add zod validation of API response in the client (task A1).
- Introduce a consent gate before /upload/guide (task C1).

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
