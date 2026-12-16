# Component Inventory — trika-maiverix (Daily Face)

## UploadPage

**File**: `app/upload/page.tsx`
**Type**: React client component (`'use client'`)
**Responsibility**: Orchestrates photo submission — camera or file selection, size validation, face detection, resize, API call, error handling, navigation to report. It is the real capture and upload boundary and so the primary consent enforcement point.

**State**: `status` (`'idle' | 'preview' | 'submitting' | 'error'`), `file`, `previewUrl`, `error`.

**Key interactions**
- Camera path (`handleOpenCamera`, line 55, `getUserMedia`) and file path both end in `handleFile` (line 36).
- `handleSubmit` (line 97): face check → resize → POST /api/analyze → `sessionStorage['df_analysis']` (line 134) → `router.push('/report')`.
- No consent flag is checked anywhere in the flow.
- Inline error panel with retry on any failure.

**Dependencies**: `lib/cameraCapture`, `lib/faceCheck` (lazy), `lib/resizeImage`, `lib/qualityMessages`, Next.js `useRouter`

---

## GuidePage

**File**: `app/upload/guide/page.tsx`
**Type**: React server component (no client logic)
**Responsibility**: Displays static photo tips and links to /upload on "I'm ready"; "Back" link goes to `/`. Lines 42-44 carry the privacy sentence "Your photo is used only for analysis and is not stored after this session." — an implicit privacy statement that overlaps US-1 AC1 and must be kept, reworded or removed once consent copy exists.

**Dependencies**: Next.js `Link`

---

## ReportPage

**File**: `app/report/page.tsx`
**Type**: React client component (`'use client'`)
**Responsibility**: Reads `df_analysis` from sessionStorage (line 27) and renders skin type, severity-badged concerns, sensitivity tags, summary, conditional dermatologist banner, disclaimer (lines 108-110). Its "Start over" and "Analyse another photo" links go to `/upload/guide` and bypass any consent that is not remembered or gated. It is the only guarded page ("No analysis found").

**Dependencies**: sessionStorage, Next.js `Link`

---

## AnalyzeAPIRoute

**File**: `app/api/analyze/route.ts`
**Type**: Next.js Route Handler (server)
**Responsibility**: Stub returning the section 8 JSON (800 ms delay, `?fail=quality` variant). No validation, no consent check.

**Dependencies**: Next.js `NextRequest`

---

## RootLayout

**File**: `app/layout.tsx`
**Type**: React server component
**Responsibility**: `<html lang="en">`, Geist font variables, body classes. Metadata is still "Create Next App" (adjacent cleanup).

**Dependencies**: `next/font/google`, `globals.css`

---

## LandingPage (Boilerplate)

**File**: `app/page.tsx`
**Type**: React server component
**Responsibility**: Placeholder create-next-app default. Task C2 replaces it; its CTA should point to `/consent` (C2 depends on C1).

**Dependencies**: `next/image`

---

## cameraCapture

**File**: `lib/cameraCapture.ts`
**Type**: Browser-only utility module
**Responsibility**: Camera capture helper for the upload page's camera path (added by the camera-capture-option work). Covered by `__tests__/cameraCapture.test.ts`.

**Dependencies**: browser media APIs

---

## faceCheck

**File**: `lib/faceCheck.ts`
**Type**: Browser-only utility module
**Responsibility**: Singleton MediaPipe `FaceDetector` wrapper. `checkFace(file)` returns `{ok: true}` for exactly one face, else `{ok: false, reason}`. No test (needs browser globals).

**Exports**: `checkFace`, `FaceCheckResult`
**Dependencies**: `@mediapipe/tasks-vision` (dynamic import); CDN WASM and TFLite model (`@latest`, unpinned)

---

## resizeImage

**File**: `lib/resizeImage.ts`
**Type**: Browser-only utility module
**Responsibility**: Scales an image so its longest edge is ≤ `maxPx` (default 1024), returns JPEG `Blob` at 0.92.

**Exports**: `resizeImage`, `calcScale`
**Dependencies**: `createImageBitmap`, `OffscreenCanvas`

---

## qualityMessages

**File**: `lib/qualityMessages.ts`
**Type**: Constants module (isomorphic)
**Responsibility**: Maps spec §8 reason codes to user-facing English strings; keeps copy in one place.

**Exports**: `QUALITY_MESSAGES`, `FACE_CHECK_MESSAGES`, `PhotoQualityReason`, `FaceCheckError`
**Dependencies**: none

---

## catalogue

**File**: `lib/catalogue.ts`
**Type**: Pure types and constants module
**Responsibility**: SPEC §9 catalogue contract: step, tier, skin-type and concern vocabularies (same as SPEC §8), `CatalogueProduct`, `tierForPrice`.

**Exports**: `PRODUCT_STEPS`, `PRICE_TIERS`, `SKIN_TYPES`, `CONCERN_TYPES`, `CatalogueProduct`, `Catalogue`, `tierForPrice`, union types
**Dependencies**: none

---

## ingredientMap

**File**: `lib/ingredientMap.ts`
**Type**: Pure rules module (370 lines)
**Responsibility**: Canonical ingredient IDs, name-to-ID lookup, per-concern look-for and avoid tables and the `lookFor` and `avoid` functions. UNREVIEWED content.

**Exports**: `INGREDIENT_IDS`, `IngredientId`, `isIngredientId`, `toIngredientId`, `INGREDIENT_SYNONYMS`, `INGREDIENT_MAP_REVIEWED`, `INGREDIENT_MAP_SOURCES`, `LOOK_FOR`, `AVOID`, `SensitivityFlag`, `lookFor`, `avoid`
**Dependencies**: `lib/catalogue.ts`

---

## consent

**File**: `lib/consent.ts`
**Type**: Pure rules module
**Responsibility**: Consent entry stored under `df_consent` with notice version; `hasConsent` fails closed on bad storage or JSON.

**Exports**: `CONSENT_KEY`, `NOTICE_VERSION`, `CONSENT_NOTICE`, `ConsentStorage`, `ConsentEntry`, `giveConsent`, `hasConsent`, `clearConsent`
**Dependencies**: none

---

## catalogueData

**File**: `data/catalogue.json`
**Type**: Static data (44 products) with `scripts/validateCatalogue.ts` as its validator
**Responsibility**: Curated Indian-market catalogue consumed by the matching rules. Per step: cleanser 10, treatment 19, moisturiser 8, sunscreen 7. Per tier: budget 22, mid 18, premium 4.

**Dependencies**: `lib/catalogue.ts` (validator only)

---

## matching (planned, B3)

Not implemented: `candidates`, `score`, `pickByStep` per SPEC §10 steps 3 to 5, to build on `lib/ingredientMap.ts` and `lib/catalogue.ts`. Not a component yet and not listed in the scope block.
