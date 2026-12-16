# API Documentation — trika-maiverix (Daily Face)

## Page Routes

| Route | File | Notes |
|---|---|---|
| `/` | `app/page.tsx` | DailyFace homepage: hero + `btn-get-started` to `/consent`; `section#how-it-works` renders HOW_IT_WORKS_STEPS as a text `<ol>` |
| `/consent` | `app/consent/page.tsx` | consent notice, continues to `/upload/guide` |
| `/upload/guide` | `app/upload/guide/page.tsx` | behind `ConsentGuard` |
| `/upload` | `app/upload/page.tsx` | behind `ConsentGuard` |
| `/report` | `app/report/page.tsx` | shows "No analysis found" if `df_analysis` is empty |

Routes that do NOT exist yet (scan 2026-12-16, footer-menu-steps): `/faq`, `/privacy`, `/about`, `/terms`, `/disclaimer`. Header and footer links today (from `lib/site.ts`): NAV_LINKS = Home `/`, How it works `/#how-it-works`, Privacy `/consent`, Get started `/consent`; FOOTER_LINKS = Home `/`, Get started `/consent`. Each link has a `testId` (`nav-*`, `footer-*`).

## Implemented Endpoints

### POST /api/analyze

**File**: `app/api/analyze/route.ts`
**Status**: Stub — ignores the request body and returns hardcoded JSON after an 800 ms delay; real vision AI call not yet implemented. No validation, no error envelope, no authentication, and no consent check.

**Request**
- Content-Type: `multipart/form-data`
- Field `front` (required by contract): image file (JPEG, resized to ≤1024 px by client before upload)
- Fields `left`, `right` (optional): side photos — ignored in the stub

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

---

## Planned but Not Implemented

### POST /api/recommend

Defined in SPEC.md §11 (tasks B3, B4). Matching logic per §10 steps 3 to 5 is B3 (this intent), the route is B4. Planned request `{ "analysis": {...}, "budget_tier": "budget | mid | premium | null" }`; planned response `{ "products": [{ "...catalogueItem", "why": "string" }] }`.

---

## Internal Pure Library APIs (B2 and catalogue)

### lib/ingredientMap

- `INGREDIENT_IDS` (frozen, 34 snake_case IDs), `type IngredientId`, `isIngredientId(value): value is IngredientId`.
- `toIngredientId(name): string` — normalise, synonym lookup, retry without bracketed notes, else snake_case guess (may be non-canonical; check with `isIngredientId`); `''` for empty input; never throws.
- `INGREDIENT_SYNONYMS: ReadonlyArray<readonly [string, IngredientId]>`.
- `LOOK_FOR`, `AVOID: Readonly<Record<ConcernType, readonly IngredientId[]>>`, frozen, alphabetical rows.
- `type SensitivityFlag = 'redness' | 'irritation' | 'none'`.
- `lookFor(concerns): IngredientId[]` — union of look-for rows minus the same concerns' avoid rows; sorted, fresh, unknown input dropped.
- `avoid(concerns, sensitivityFlags): IngredientId[]` — union of avoid rows plus `fragrance` for `redness` or `irritation`; sorted, fresh.
- `INGREDIENT_MAP_REVIEWED = false`, `INGREDIENT_MAP_SOURCES` — lists are unreviewed.

### lib/catalogue

- `PRODUCT_STEPS`, `PRICE_TIERS`, `SKIN_TYPES`, `CONCERN_TYPES` (as const) and their union types.
- `CatalogueProduct { id, name, brand, step, price_inr, tier, skin_types, key_ingredients, all_ingredients, targets, fragrance_free, image_url? }`, `Catalogue`.
- `tierForPrice(price_inr)` — under 500 budget, 500 to 1500 mid, above 1500 premium.
- No severity or analysis type, and no JSON loader, yet (`lib/contract.ts` is task A1, not merged).

### lib/consent

`CONSENT_KEY`, `NOTICE_VERSION` ('v2'), `CONSENT_NOTICE`, `giveConsent`, `hasConsent`, `clearConsent` over a `ConsentStorage` interface (`getItem`, `setItem`, `removeItem`).

### data/catalogue.json

Bare JSON array of 44 `CatalogueProduct` objects (ids c001 on, no `image_url`). `all_ingredients` entries are snake_case names, not guaranteed canonical IDs: 18 distinct entries (for example aqua, dimethicone, vitamin_e, titanium_dioxide) are not in `INGREDIENT_IDS`, and some of those resolve through synonyms. No product lists `fragrance`; 34 are `fragrance_free: true`.

## Internal Browser APIs and State

### lib/faceCheck — `checkFace(file: File): Promise<FaceCheckResult>`

Client-side only, lazy-loaded. MediaPipe `FaceDetector` (BlazeFace Short Range) fetched at runtime from jsdelivr (WASM, `@latest`) and googleapis (model). Returns `{ ok: true }` or `{ ok: false; reason: 'no_face' | 'multiple_faces' }`.

### lib/resizeImage — `resizeImage(file: File, maxPx?: number): Promise<Blob>`

Client-side only. `createImageBitmap` + `OffscreenCanvas`, default `maxPx = 1024`, JPEG at 0.92. Pure `calcScale(width, height, maxPx)` exported for unit tests.

### lib/qualityMessages — constants

`QUALITY_MESSAGES: Record<PhotoQualityReason, string>`, `FACE_CHECK_MESSAGES: Record<FaceCheckError, string>`.

### lib/cameraCapture

Browser-only camera-capture helper used by the upload page's camera path; covered by `__tests__/cameraCapture.test.ts`.
### sessionStorage contract

- `df_analysis`: the analysis JSON. Written at `app/upload/page.tsx:134` (before the `usable` check), read at `app/report/page.tsx:27`. It is the only inter-page state: no photo state across pages and no URL params. No consent key exists yet.

## Error Format

SPEC.md §11 defines `{ "error": { "code": "...", "message": "..." } }` (not enforced by the stub). The upload page shows a generic "Something went wrong" on any non-ok response and does not parse structured error codes.

## Additional Page Routes (footer-menu-steps, seen in responsive-spacing scan)

| Route | File | Notes |
|---|---|---|
| /faq, /about, /terms, /disclaimer, /privacy | `app/<name>/page.tsx` | Static server pages via `ContentPage`; `metadata.title` `<Name> | DailyFace`; test ids `page-faq` etc. |
