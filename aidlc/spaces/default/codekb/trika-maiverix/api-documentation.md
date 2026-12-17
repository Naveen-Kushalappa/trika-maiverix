# API Documentation — trika-maiverix (Daily Face)

## Page Routes

| Route | File | Notes |
|---|---|---|
| `/` | `app/page.tsx` | DailyFace homepage: hero + `btn-get-started` to `/consent`; `section#how-it-works` from `HowItWorks` |
| `/consent` | `app/consent/page.tsx` | consent notice, continues to `/upload/guide` |
| `/upload/guide` | `app/upload/guide/page.tsx` | behind `ConsentGuard` |
| `/upload` | `app/upload/page.tsx` | behind `ConsentGuard` |
| `/report` | `app/report/page.tsx` | shows "No analysis found" if `df_analysis` is empty; `recommendations-link` to `/recommendations` |
| `/recommendations` | `app/recommendations/page.tsx` | same empty state; not behind `ConsentGuard`; no URL parameters |
| `/faq`, `/about`, `/terms`, `/disclaimer`, `/privacy` | `app/<name>/page.tsx` | Static server pages via `ContentPage`; `metadata.title` `<Name> | DailyFace`; test ids `page-faq` etc. |

Header links (from `lib/site.ts`): About Us `/about`, Privacy `/privacy`, Get started `/consent` (button). Footer links: FAQ, Privacy, About Us, Terms & Conditions, Disclaimer, Get Started. Each link has a `testId` (`nav-*`, `footer-*`).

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

Defined in SPEC.md §11 (task B4); the route is absent from `app/api/`. Planned request `{ "analysis": {...}, "budget_tier": "budget | mid | premium | null" }`; planned response `{ "products": [{ "...catalogueItem", "why": "string" }] }`; errors `{ "error": { "code", "message" } }`; target under 5 s (SPEC §12). Because the response carries the whole catalogue item, an `image_url` set in the catalogue is already part of this contract. Verified against code at commit 765b18c (provider-recommend-api scan):

- The mock's `RecommendResponse` is exactly `{ products: RecommendedProduct[] }` where `RecommendedProduct = CatalogueProduct & { why: string }`, so SPEC §11 and the mock agree; the page needs no change besides its fetch wrapper.
- The page sends `choice` (`'all' | 'budget' | 'mid' | 'premium'`); `budget_tier` is optional, so `'all'` maps to absent.
- `pickByStep` adds `outside_budget: boolean` to each pick; SPEC §11 does not list it, the page ignores it.
- `pickByStep` can omit a step, so a response may lack a sunscreen (US-6 AC6 wants one always); the page copes by showing "No product in this budget".
- Input is not validated anywhere today. `df_analysis` may hold a quality-fail object (`skin_type: null`, empty concerns), because the upload page stores it before checking `photo_quality.usable`.
- The page treats any rejected promise as the error view, so a client wrapper must throw on a non-2xx status.
- `df_skin_analysis` (MediaPipe skin colour, acne, pores, dark spots, redness, swelling) is a different, browser-only shape and is never part of this request. Per SPEC §10 and PLAN B4 the handler validates input, runs the pure rules (steps 1 to 5), asks the LLM for `why` for the chosen products only, runs `guardExplanation` on each `why`, and falls back to a fixed `why` if the LLM fails.

### Analysis contract (SPEC §8) as typed in code

- SPEC §8 fields: `photo_quality{usable, reason}`, `skin_type`, `concerns[{type, severity, zones}]`, `sensitivity_flags`, `referral_flag`, `confidence`; §11 adds `summary`. The stub emits all of them.
- No shared type or validator exists (PLAN A1 open, no zod). Three local versions: `Analysis` in `app/report/page.tsx`, `RecommendAnalysis` in `lib/mockRecommend.ts` (both loose strings), `AnalysisInput` in `lib/recommend.ts` (typed skin type, severity and flags).
- Reusable vocabularies: `SKIN_TYPES`, `CONCERN_TYPES` (`lib/catalogue.ts`), `SensitivityFlag` (`lib/ingredientMap.ts`), `Severity` (`lib/recommend.ts`), `PhotoQualityReason` (`lib/qualityMessages.ts`). Zones and confidence are not typed anywhere shared.

---

## Internal Pure Library APIs

### lib/mockRecommend

- `getRecommendations(analysis: RecommendAnalysis, budgetTier: BudgetChoice = 'all'): Promise<{ products: RecommendedProduct[] }>`. Each product is its catalogue entry unchanged plus `why`. The analysis is ignored. Throws if a fixed pick is missing from the catalogue.
- Also exports `RecommendAnalysis { skin_type: string; concerns: { type: string; severity: string; zones: string[] }[]; sensitivity_flags: string[]; referral_flag: boolean; confidence: string; summary: string | null }` and `RecommendResponse`. The page and `mockRecommend.test.ts` import them from here.

### lib/recommendations

- `BudgetChoice` (`'all' | PriceTier`), `RecommendedProduct` (`CatalogueProduct & { why }`), `DEFAULT_BUDGET` (`'all'`), `MAX_PRODUCTS` (6), `EMPTY_STEP_NOTE`, `BUDGET_OPTIONS` (value, label, band), `STEP_LABELS`, `StepSection`.
- `formatPrice(price_inr)`: `₹` plus en-IN separators.
- `buildStepSections(products)`: always four sections in step order, six products at most, each with `empty`.
- `outOfTierLabel(product, choice)`: the product's real price band, or null.
- `needsDermatologistBanner({ referral_flag, concerns })`: true for the flag or any `severe` concern.

### lib/recommend (B3)

- `candidates(analysis, catalogue, budgetTier?)`: skin type, tier, fragrance flag and avoid-list filter, in catalogue order.
- `score(product, analysis)`: 3 x severity weight per targeted concern, plus 1 per distinct look-for key ingredient.
- `pickByStep(candidates, analysis, { budgetTier }?)`: one product per step, a second treatment only for another concern; ties by price, then id; falls back to other tiers with `outside_budget: true`. Pass it candidates computed WITHOUT a tier. A step with no candidate is omitted.
- Types: `AnalysisInput { skin_type: SkinType; concerns: ReadonlyArray<{ type: string; severity: Severity }>; sensitivity_flags: readonly SensitivityFlag[] }`, `Severity`, `PickedProduct = CatalogueProduct & { outside_budget: boolean }`.

### lib/catalogue

- `PRODUCT_STEPS`, `PRICE_TIERS`, `SKIN_TYPES`, `CONCERN_TYPES` (as const) and their union types.
- `CatalogueProduct { id, name, brand, step, price_inr, tier, skin_types, key_ingredients, all_ingredients, targets, fragrance_free, image_url? }`, `Catalogue`.
- `tierForPrice(price_inr)` — under 500 budget, 500 to 1500 mid, above 1500 premium.

### lib/ingredientMap (B2)

- `INGREDIENT_IDS` (frozen, 34 snake_case IDs), `type IngredientId`, `isIngredientId(value): value is IngredientId`.
- `toIngredientId(name): string` — normalise, synonym lookup, retry without bracketed notes, else snake_case guess (may be non-canonical; check with `isIngredientId`); `''` for empty input; never throws.
- `INGREDIENT_SYNONYMS: ReadonlyArray<readonly [string, IngredientId]>`.
- `LOOK_FOR`, `AVOID: Readonly<Record<ConcernType, readonly IngredientId[]>>`, frozen, alphabetical rows.
- `type SensitivityFlag = 'redness' | 'irritation' | 'none'`.
- `lookFor(concerns): IngredientId[]` — union of look-for rows minus the same concerns' avoid rows; sorted, fresh, unknown input dropped.
- `avoid(concerns, sensitivityFlags): IngredientId[]` — union of avoid rows plus `fragrance` for `redness` or `irritation`; sorted, fresh.
- `INGREDIENT_MAP_REVIEWED = false`, `INGREDIENT_MAP_SOURCES` — lists are unreviewed.

### lib/explanationGuard — `guardExplanation(product, explanation, catalogue): GuardResult { ok: boolean; unverifiedMentions: string[] }`

Pure post-check (B6, SPEC §13 T5): flags any catalogue-wide ingredient term in the text that is not in this product's `all_ingredients`. It makes no AI call, and its header names `/api/recommend` as its caller. It does not check product names, brands, numbers or sentence count.

### Environment variables (read in no code yet)

`.env.local` (gitignored, untracked) defines `NEXT_PUBLIC_GROQ_API_KEY` and `NEXT_PUBLIC_GEMINI_API_KEY`. No `process.env` read exists in `app/`, `lib/`, `__tests__/` or `scripts/`, and there is no `.env.example` (PLAN A2). The `NEXT_PUBLIC_` prefix makes Next.js inline a referenced value into client bundles, against SPEC §12 and T8.

### lib/consent

`CONSENT_KEY`, `NOTICE_VERSION` ('v2'), `CONSENT_NOTICE`, `giveConsent`, `hasConsent`, `clearConsent` over a `ConsentStorage` interface (`getItem`, `setItem`, `removeItem`).

### data/catalogue.json

Bare JSON array of 44 `CatalogueProduct` objects: ids c001 to c010, t001 to t019, m001 to m008, s001 to s007. Every entry has all required fields; none has `image_url`, and there is no link, source or retailer field and no URL anywhere in `data/`. `all_ingredients` entries are snake_case names, not guaranteed canonical IDs: 18 distinct entries (for example aqua, dimethicone, vitamin_e, titanium_dioxide) are not in `INGREDIENT_IDS`, and some of those resolve through synonyms. No product lists `fragrance`; 34 are `fragrance_free: true`.

### scripts/validateCatalogue

`npm run validate:catalogue`, optional file path argument; exit code 1 and a list on any error. `image_url` may be absent; when present it must be a string, with no check for empty text, URL form or file existence. Unknown fields are ignored, not rejected.

## Internal Browser APIs and State

### lib/faceCheck — `checkFace(file: File): Promise<FaceCheckResult>`

Client-side only, lazy-loaded. MediaPipe `FaceDetector` (BlazeFace Short Range) fetched at runtime from jsdelivr (WASM, `@latest`) and googleapis (model). Returns `{ ok: true }` or `{ ok: false; reason: 'no_face' | 'multiple_faces' }`. The file now also references the FaceLandmarker model (not read this run).

### lib/resizeImage — `resizeImage(file: File, maxPx?: number): Promise<Blob>`

Client-side only. `createImageBitmap` + `OffscreenCanvas`, default `maxPx = 1024`, JPEG at 0.92. Pure `calcScale(width, height, maxPx)` exported for unit tests.

### lib/qualityMessages — constants

`QUALITY_MESSAGES: Record<PhotoQualityReason, string>`, `FACE_CHECK_MESSAGES: Record<FaceCheckError, string>`.

### lib/cameraCapture

Browser-only camera-capture helper used by the upload page's camera path; covered by `__tests__/cameraCapture.test.ts`.

### sessionStorage contract

- `df_analysis`: the analysis JSON. Written at `app/upload/page.tsx:206`, read by the report and recommendations pages without validation.
- `df_skin_analysis`: optional browser-side result (skin colour, acne, pores, dark spots, redness, swelling). Written at `app/upload/page.tsx:208`, read by the report page only.
- `df_consent`: the consent entry (`lib/consent.ts`).
- The chosen budget is page state only; it is not stored.

## Error Format

SPEC.md §11 defines `{ "error": { "code": "...", "message": "..." } }` (not enforced by the stub). The upload page shows a generic "Something went wrong" on any non-ok response and does not parse structured error codes. The recommendations page shows "We could not load products. Please try again." for any rejected request.
