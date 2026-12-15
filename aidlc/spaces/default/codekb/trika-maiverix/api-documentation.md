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

**Allowed field values** (from SPEC.md §8)

| Field | Allowed values |
|---|---|
| `skin_type` | `oily`, `dry`, `combination`, `normal` |
| `concerns[].type` | `acne`, `dark_spots`, `pigmentation`, `enlarged_pores`, `dryness`, `oiliness`, `fine_lines`, `redness`, `dark_circles` |
| `concerns[].severity` | `mild`, `moderate`, `severe` |
| `concerns[].zones` | `forehead`, `nose`, `left_cheek`, `right_cheek`, `chin`, `under_eyes`, `t_zone` |
| `sensitivity_flags` | `redness`, `irritation`, `none` |
| `confidence` | `low`, `medium`, `high` |
| `photo_quality.reason` | `null`, `too_dark`, `blurry`, `face_not_visible`, `multiple_faces`, `filter_detected` |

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

---

## Internal Browser APIs

### lib/faceCheck — `checkFace(file: File): Promise<FaceCheckResult>`

Client-side only. Lazy-loaded. Uses MediaPipe Tasks Vision `FaceDetector` with BlazeFace Short Range model loaded from Google Cloud Storage. Returns `{ ok: true }` or `{ ok: false; reason: 'no_face' | 'multiple_faces' }`.

### lib/resizeImage — `resizeImage(file: File, maxPx?: number): Promise<Blob>`

Client-side only. Uses `createImageBitmap` and `OffscreenCanvas`. Default `maxPx = 1024`. Returns JPEG Blob at quality 0.92. Pure helper `calcScale(width, height, maxPx): number` is exported for unit testing.

### lib/qualityMessages — constants

```typescript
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
