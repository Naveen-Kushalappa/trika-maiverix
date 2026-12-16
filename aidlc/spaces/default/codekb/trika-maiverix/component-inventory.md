# Component Inventory — trika-maiverix (Daily Face)

Sections for `app/` components were written by the camera-capture-option scan and were only skimmed by the ingredient-map scan (imports re-checked at dde73a9). The `lib/` components were re-analyzed at dde73a9.

## UploadPage

**File**: `app/upload/page.tsx`
**Type**: React client component (`'use client'`)
**Responsibility**: Orchestrates the full photo submission flow — file selection or camera capture, size validation, face detection, image resize, API call, error handling, and navigation to report.

**State**
- `status`: `'idle' | 'preview' | 'submitting' | 'error' | 'camera'` (the `'camera'` state was added at dde73a9)
- `file`: `File | null`
- `previewUrl`: `string | null` (object URL)
- `error`: `string | null`

**Key interactions**
- Renders a dashed square button that triggers a hidden `<input type="file">` on click
- On file change: validates size, creates preview object URL
- On submit: runs face check → resize → POST /api/analyze → sessionStorage → router.push('/report')
- Inline error panel with retry button on any failure

**Dependencies**: `lib/faceCheck` (lazy), `lib/resizeImage`, `lib/qualityMessages`, `lib/cameraCapture`, Next.js `useRouter`

---

## GuidePage

**File**: `app/upload/guide/page.tsx`
**Type**: React server component
**Responsibility**: Displays 5 static photo tips. Entry point before the upload flow. Links to /upload on "I'm ready".

**Dependencies**: Next.js `Link`; no lib dependencies

---

## ReportPage

**File**: `app/report/page.tsx`
**Type**: React client component (`'use client'`)
**Responsibility**: Reads `df_analysis` from sessionStorage and renders the structured skin report — skin type, severity-badged concerns with zones, sensitivity tags, plain-language summary, dermatologist referral banner (conditional), disclaimer, and "Analyse another photo" link.

**Key types**: `Analysis`, `Concern` (local; `Concern.type` is `string`, not a §8 union), `SEVERITY_COLOUR` map
**Dependencies**: sessionStorage (browser), Next.js `Link`; no lib dependencies

---

## AnalyzeAPIRoute

**File**: `app/api/analyze/route.ts`
**Type**: Next.js Route Handler (server)
**Responsibility**: Accepts multipart POST with `front` image, returns section 8 JSON. Currently a stub with hardcoded happy-path and quality-fail responses; real vision AI call not yet implemented.

**Dependencies**: Next.js `NextRequest`; no external packages

---

## RootLayout

**File**: `app/layout.tsx`
**Type**: React server component
**Responsibility**: Wraps every page with `<html lang="en">`, Geist font variables, antialiasing class, and `min-h-full flex flex-col` body.

**Dependencies**: `next/font/google` (Geist, Geist_Mono), `globals.css`

---

## LandingPage (Boilerplate)

**File**: `app/page.tsx`
**Type**: React server component
**Responsibility**: Placeholder — still the create-next-app default. Task C2 will replace it with a custom value proposition and consent gate entry point.

**Dependencies**: `next/image`

---

## cameraCapture

**File**: `lib/cameraCapture.ts`
**Type**: Browser API wrapper module (SSR-safe to import)
**Responsibility**: Detects camera support, opens the rear-facing camera into a `<video>` element, captures the current frame as a JPEG Blob, and stops the stream's tracks.

**Exports**: `isCameraSupported`, `openCamera`, `captureFrame`, `stopStream`
**Dependencies**: Browser `navigator.mediaDevices.getUserMedia`, `HTMLVideoElement`, `OffscreenCanvas` — no npm packages
**Tests**: `__tests__/cameraCapture.test.ts` (6 cases, including a `NotAllowedError` rejection)

---

## faceCheck

**File**: `lib/faceCheck.ts`
**Type**: Browser-only utility module
**Responsibility**: Singleton MediaPipe `FaceDetector` wrapper. `checkFace(file)` returns `{ok: true}` for exactly one face, `{ok: false, reason}` for zero or multiple faces.

**Exports**: `checkFace`, `FaceCheckResult` type
**Dependencies**: `@mediapipe/tasks-vision` (dynamic import); external CDN for WASM and TFLite model
**Tests**: none (needs browser globals)

---

## resizeImage

**File**: `lib/resizeImage.ts`
**Type**: Browser-only utility module
**Responsibility**: Scales an image file down so its longest edge is at most `maxPx` (default 1024), returns a JPEG `Blob` at 0.92 quality. Pure `calcScale` helper is exported for unit testing.

**Exports**: `resizeImage`, `calcScale`
**Dependencies**: Browser `createImageBitmap`, `OffscreenCanvas` — no npm packages
**Tests**: `__tests__/resizeImage.test.ts` (5 cases on `calcScale`)

---

## qualityMessages

**File**: `lib/qualityMessages.ts`
**Type**: Constants module (isomorphic)
**Responsibility**: Maps spec §8 reason codes to user-facing English strings. Keeps all copy in one place so PM/UX can edit strings without touching logic. It is the closest existing precedent for a spec-keyed lookup module such as the planned ingredient map.

**Exports**: `QUALITY_MESSAGES`, `FACE_CHECK_MESSAGES`, `PhotoQualityReason` type, `FaceCheckError` type
**Dependencies**: none
**Tests**: `__tests__/qualityMessages.test.ts` (7 generated cases, one per spec code)

---

## Planned (not present at dde73a9)

- `lib/ingredientMap.ts` — task B2; concern → look-for / avoid ingredient IDs from SPEC.md §9.
- Recommendation rules — task B3; `lookFor`, `avoid`, `candidates`, `score`, `pickByStep` per SPEC.md §10.
- `catalogue.json` — SPEC.md §9; 30–50 products.
- `POST /api/recommend` — task B4.
