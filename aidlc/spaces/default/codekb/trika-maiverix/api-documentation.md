# API Documentation — trika-maiverix (Daily Face)

## Implemented Endpoints

### POST /api/analyze

**File**: `app/api/analyze/route.ts`
**Status**: Stub — returns hardcoded JSON; real vision AI call not yet implemented.

**Request**
- Content-Type: `multipart/form-data`
- Field `front` (required): image file (JPEG, resized to ≤1024 px by client before upload)
- Fields `left`, `right` (optional): side photos — parsed by the route but ignored in the stub

**Query Parameters**
- `?fail=quality`: triggers the quality-fail response (dev/QA testing only)

**Response (success)**
```json
{
  "photo_quality": { "usable": true, "reason": null },
  "skin_type": "combination",
  "concerns": [
    { "type": "acne", "severity": "mild", "zones": ["chin", "forehead"] },
    { "type": "dark_spots", "severity": "moderate", "zones": ["left_cheek", "right_cheek"] }
  ],
  "sensitivity_flags": ["redness"],
  "referral_flag": false,
  "confidence": "medium",
  "summary": "..."
}
```

**Response (quality fail)**
```json
{
  "photo_quality": { "usable": false, "reason": "too_dark" },
  "skin_type": null,
  "concerns": [],
  "sensitivity_flags": [],
  "referral_flag": false,
  "confidence": "low",
  "summary": null
}
```

**Allowed field values** (from SPEC.md §8; re-verified against SPEC.md at dde73a9)

| Field | Allowed values |
|---|---|
| `skin_type` | `oily`, `dry`, `combination`, `normal` |
| `concerns[].type` | `acne`, `dark_spots`, `pigmentation`, `enlarged_pores`, `dryness`, `oiliness`, `fine_lines`, `redness`, `dark_circles` |
| `concerns[].severity` | `mild`, `moderate`, `severe` |
| `concerns[].zones` | `forehead`, `nose`, `left_cheek`, `right_cheek`, `chin`, `under_eyes`, `t_zone` |
| `sensitivity_flags` | `redness`, `irritation`, `none` |
| `confidence` | `low`, `medium`, `high` |
| `photo_quality.reason` | `null`, `too_dark`, `blurry`, `face_not_visible`, `multiple_faces`, `filter_detected` |

Of these, only `photo_quality.reason` (minus `null`) has a TypeScript type in code (`PhotoQualityReason`, `lib/qualityMessages.ts`). `concerns[].type` has no union type anywhere; `app/report/page.tsx` declares it as `string`.

**Simulated latency**: 800 ms (stub).

---

## Planned but Not Implemented

### POST /api/recommend

Defined in SPEC.md §11. Not yet implemented (tasks B3, B4).

**Planned request**
```json
{ "analysis": { ... }, "budget_tier": "budget | mid | premium | null" }
```

**Planned response**
```json
{ "products": [{ "...catalogueItem", "why": "string" }] }
```

### lib/ingredientMap (task B2)

Not present at dde73a9. PLAN.md task B2: "Concern→ingredient map as `lib/ingredientMap.ts` (from §9, marked unreviewed)", done when it exports `lookFor` / `avoid` per concern. Consumed by task B3's pure functions (`lookFor`, `avoid`, `candidates`, `score`, `pickByStep`).

---

## Spec Data Contracts Feeding the Recommendation Layer

### Catalogue item (SPEC.md §9)

```json
{
  "id": "p001",
  "name": "Example Salicylic Face Wash",
  "brand": "Example Brand",
  "step": "cleanser",
  "price_inr": 349,
  "tier": "budget",
  "skin_types": ["oily", "combination"],
  "key_ingredients": ["salicylic_acid", "niacinamide"],
  "all_ingredients": ["..."],
  "targets": ["acne", "oiliness", "enlarged_pores"],
  "fragrance_free": true,
  "image_url": "optional"
}
```

- `step`: `cleanser`, `treatment`, `moisturiser`, `sunscreen`.
- `targets` uses §8 concern values.
- `key_ingredients` and `all_ingredients` hold ingredient identifiers; the only examples are snake_case (`salicylic_acid`, `niacinamide`). No catalogue file exists yet (30–50 products planned).

### Concern → ingredient map (SPEC.md §9, unreviewed)

| Concern row (as written in SPEC.md) | Look for | Avoid / use with care |
|---|---|---|
| acne | salicylic acid, niacinamide, benzoyl peroxide, adapalene* | heavy oils, comedogenic ingredients |
| oiliness / enlarged pores | niacinamide, salicylic acid, clay | heavy creams |
| dark spots / pigmentation | niacinamide, vitamin C, alpha arbutin, azelaic acid | — |
| dryness | hyaluronic acid, ceramides, glycerin | alcohol-heavy formulas |
| fine lines | retinol, peptides | (avoid strong actives if sensitive) |
| redness / sensitivity | centella, ceramides, panthenol | fragrance, strong acids, high-strength retinol |
| dark circles | caffeine, vitamin C | — |

\*Prescription-strength items are excluded from the catalogue.

Mapping notes for an implementation (facts from the spec, no decision taken):

- Seven rows cover the nine §8 concern values: `oiliness` and `enlarged_pores` share a row, as do `dark_spots` and `pigmentation`. `redness` shares its row with "sensitivity", which is not a §8 concern value.
- Ingredient names are written in prose ("vitamin C", "alpha arbutin"), not as identifiers.
- Avoid entries are not all ingredients: `heavy creams` and `alcohol-heavy formulas` describe product formats; `heavy oils`, `comedogenic ingredients`, `strong acids` and `strong actives` are classes; `high-strength retinol` is a strength qualifier on an ingredient that `fine lines` lists as look-for.
- `dark spots / pigmentation` and `dark circles` have no avoid entry (`—`).

### Recommendation logic (SPEC.md §10)

```
1. look_for  = union of "look for" ingredients for each concern
2. avoid     = union of "avoid" ingredients for each concern
               + fragrance (if sensitivity_flags contains redness/irritation)
3. candidates = catalogue products where skin_types includes analysis.skin_type
                AND no all_ingredients item in avoid
                AND (budget_tier is empty OR tier == budget_tier)
4. score: +3 per concern in targets, weighted by severity (mild 1, moderate 2, severe 3)
          +1 per key_ingredient in look_for
5. pick top product per step: treatment (top 1–2), cleanser, moisturiser, sunscreen (always)
```

SPEC.md states steps 1–5 are pure functions with no AI. Steps 2–4 compare map output with catalogue `all_ingredients` / `key_ingredients` by membership, so the map and the catalogue must use the same identifiers.

---

## Internal Browser APIs

### lib/cameraCapture

Added by intent camera-capture-option (commit dde73a9). Safe to import in SSR and Node; only `isCameraSupported` and `stopStream` run without browser APIs.

| Export | Signature | Behaviour |
|---|---|---|
| `isCameraSupported` | `(): boolean` | `true` only when `navigator.mediaDevices.getUserMedia` is a function |
| `openCamera` | `(videoEl: HTMLVideoElement): Promise<MediaStream>` | Requests `{ video: { facingMode: 'environment' }, audio: false }`, sets `videoEl.srcObject`, awaits `play()`, returns the stream. Rejections from `getUserMedia` (e.g. `NotAllowedError`) propagate |
| `captureFrame` | `(videoEl: HTMLVideoElement): Promise<Blob>` | Draws the current frame to an `OffscreenCanvas` (falls back to 640×480 when `videoWidth`/`videoHeight` are 0) and returns a JPEG Blob at quality 0.92 |
| `stopStream` | `(stream: MediaStream \| null): void` | Stops every track; no-op for `null` |

### lib/faceCheck — `checkFace(file: File): Promise<FaceCheckResult>`

Client-side only. Lazy-loaded. Uses MediaPipe Tasks Vision `FaceDetector` with BlazeFace Short Range model loaded from Google Cloud Storage. Returns `{ ok: true }` or `{ ok: false; reason: 'no_face' | 'multiple_faces' }`. Image load failure rejects with `Error('Image load failed')`.

### lib/resizeImage — `resizeImage(file: File, maxPx?: number): Promise<Blob>`

Client-side only. Uses `createImageBitmap` and `OffscreenCanvas`. Default `maxPx = 1024`. Returns JPEG Blob at quality 0.92. Pure helper `calcScale(width, height, maxPx): number` (`Math.min(1, maxPx / Math.max(width, height))`) is exported for unit testing.

### lib/qualityMessages — constants

```typescript
type PhotoQualityReason = 'too_dark' | 'blurry' | 'face_not_visible' | 'multiple_faces' | 'filter_detected'
type FaceCheckError = 'no_face' | 'multiple_faces'
QUALITY_MESSAGES: Record<PhotoQualityReason, string>  // 5 reason codes → user strings
FACE_CHECK_MESSAGES: Record<FaceCheckError, string>   // 2 error codes → user strings
```

---

## Error Format

SPEC.md §11 defines the standard error envelope (not yet enforced by the stub):
```json
{ "error": { "code": "...", "message": "..." } }
```

The upload page catches HTTP non-ok responses with a generic "Something went wrong" message; it does not parse structured error codes yet.
