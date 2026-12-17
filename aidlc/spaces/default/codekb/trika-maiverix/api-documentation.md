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

There is no `/privacy-policy` route; the privacy text is at `/privacy`, titled "Privacy".

Header links (from `lib/site.ts`): About Us `/about`, Privacy `/privacy`, Get started `/consent` (button). Footer links: FAQ, Privacy, About Us, Terms & Conditions, Disclaimer, Get Started. Each link has a `testId` (`nav-*`, `footer-*`).

## Implemented Endpoints

### POST /api/analyze

> Stale since PR #13: the route is now a wrapper over `lib/analyzeService.ts` and `lib/analyzeUpload.ts`. The stub description below is from a80ea8f.

**File**: `app/api/analyze/route.ts`
**Status**: Stub — ignores the request body and returns hardcoded JSON after an 800 ms delay (`:28-34`); real vision AI call not yet implemented (intent 261217-real-analyze-endpoint, PLAN A3-A5). No validation, no error envelope, no authentication, no consent check, no size limit, no test.

**Request** (as the upload page sends it, `app/upload/page.tsx:199-203`)
- Content-Type: `multipart/form-data`
- Field `front` (required by SPEC §11): the resized JPEG blob, file name `front.jpg` (longest edge ≤ 1024 px, quality 0.92)
- Fields `left`, `right` (optional in SPEC §11): never sent by the page; ignored by the stub

**Query Parameters**
- `?fail=quality`: triggers the quality-fail response (dev/QA testing only; nothing in the app uses it)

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

Note: the quality-fail object has `skin_type: null` and `confidence: "low"`, which SPEC §8's allowed values do not list for `skin_type` (a validator has to allow null there when `usable` is false). SPEC §8's JSON example omits `summary`; §11 adds it.

**Allowed field values** (from SPEC.md §8, frozen)

| Field | Allowed values |
|---|---|
| `skin_type` | `oily`, `dry`, `combination`, `normal` |
| `concerns[].type` | `acne`, `dark_spots`, `pigmentation`, `enlarged_pores`, `dryness`, `oiliness`, `fine_lines`, `redness`, `dark_circles` |
| `concerns[].severity` | `mild`, `moderate`, `severe` |
| `concerns[].zones` | `forehead`, `nose`, `left_cheek`, `right_cheek`, `chin`, `under_eyes`, `t_zone` |
| `sensitivity_flags` | `redness`, `irritation`, `none` |
| `confidence` | `low`, `medium`, `high` |
| `photo_quality.reason` | `null`, `too_dark`, `blurry`, `face_not_visible`, `multiple_faces`, `filter_detected` |

SPEC rules for the real route (§8, §11, US-3, US-4, US-5): JSON only, validated with a schema library; temperature 0 or the lowest available; report only clearly visible signs; `referral_flag: true` for anything unusual; invalid output retried once, then a friendly error; under 20 s for a front photo; errors as `{ "error": { "code", "message" } }`; summary of 2 to 4 sentences from the structured result only.

**Client handling today** (`app/upload/page.tsx:203-224`): any non-ok status, network failure or JSON failure shows "Something went wrong. Check your connection and try again."; the error body is not read. An ok body is stored as `df_analysis` and, when `photo_quality.usable` is falsy, `QUALITY_MESSAGES[reason]` (or "Your photo could not be used. Please try again with a clearer photo.") shows in the inline error panel; otherwise `router.push('/report')`.

### POST /api/recommend

**File**: `app/api/recommend/route.ts` (B4, delivered); logic in `lib/recommendService.ts`.

**Request**: JSON `{ "analysis": {...}, "budget_tier"?: "budget" | "mid" | "premium" | "all" }`. The body is read with `readLimited` (32 KB, abortable) inside a 4.5 s abort timer that starts when the handler starts. `lib/recommendInput.ts` requires `analysis.skin_type` in `SKIN_TYPES` and, if present, `concerns` to be an array; it drops unknown concern types, severities, zones and flags, sorts, and keeps at most 9 concerns and a 500-character `summary`. `budget_tier` absent or `"all"` means none.

**Response**: `200 { "products": [{ ...catalogueItem, "why": string, "outside_budget": boolean }] }`. The full `CatalogueProduct` entry is spread into each product, so `image_url` (when present in the catalogue) is included in the response. A provider failure, a slow provider, the daily cap or the kill switch never fails the request: template sentences fill in.

**Errors** (fixed messages, `lib/recommendService.ts:89-95`): `400 invalid_json`, `400 invalid_analysis`, `400 invalid_budget_tier`, `413 payload_too_large`, `500 internal_error`, all as `{ "error": { "code", "message" } }`.

**Behaviour limits**: providers tried in order Gemini (max 2500 ms) then Groq (max 1500 ms, only with 500 ms left), each at most once, each call counted by `budget.tryTake()`; a complete AI answer is cached 10 minutes (max 100 entries, HMAC key). One log line per call with only closed-union fields. Detail in `component-inventory.md` (recommendService, llmProviderLayer).

**Image URL note**: `image_url` is optional in `CatalogueProduct`. When present in `data/catalogue.json`, it is an absolute `https://` URL pointing to a brand or CDN host. The route passes it through unchanged. `ProductImage` on the client currently does not display it because `productImageSrc` in `lib/recommendations.ts` rejects all non-in-app-path URLs (see `architecture.md`, Product Image Display).

### Analysis contract (SPEC §8) as typed in code

- SPEC §8 fields: `photo_quality{usable, reason}`, `skin_type`, `concerns[{type, severity, zones}]`, `sensitivity_flags`, `referral_flag`, `confidence`; §11 adds `summary`. The stub emits all of them.
- No shared type or validator exists (PLAN A1 open: no `lib/contract.ts`, no `mocks/`, no zod in `package.json`). Local versions: `Analysis` in `app/report/page.tsx` (loose strings), `RecommendAnalysis` in `lib/recommendations.ts`, `AnalysisInput` in `lib/recommend.ts` (typed skin type, severity and flags), and `CleanAnalysis` in `lib/recommendInput.ts` (typed concern types, severities, zones, flags; no `confidence`, `referral_flag` or `photo_quality`).
- Reusable vocabularies: `SKIN_TYPES`, `CONCERN_TYPES` (`lib/catalogue.ts`), `ZONE_CODES` and `CleanSensitivityFlag` (`lib/recommendInput.ts`, server-only module), `SensitivityFlag` (`lib/ingredientMap.ts`), `Severity` (`lib/recommend.ts`), `PhotoQualityReason` (`lib/qualityMessages.ts`, isomorphic). Confidence and `referral_flag` are not typed in any shared module.
- Dependency note: zod 4.6.7 is present in `node_modules` only as a dev-only transitive dependency of `eslint-plugin-react-hooks` (`package-lock.json:3548`, `:6667-6671`). It is not in `package.json`; using it needs `npm install zod`. SPEC §15 states a "zero new dependencies" posture; SPEC §8 asks for validation "with a schema library (e.g. zod / Pydantic)", so the two statements conflict for PLAN A1/A3 and the team has to decide.

---

## Internal Server APIs (lib)

### lib/llm (provider layer, server-only)

- `ProviderRequest { system: string; user: string; maxOutputTokens: number; signal: AbortSignal; jsonSchema?: Record<string, unknown> }`; `ProviderResult = { ok: true; text } | { ok: false; kind }`; `LlmProvider { name: 'gemini' | 'groq'; enabled: boolean; generateJson(request): Promise<ProviderResult> }`; `FetchLike`. No image field.
- `PROVIDER_ERROR_KINDS`: `no_key`, `timeout`, `http_error`, `bad_json`, `truncated`, `refused`.
- `readLlmConfig(env = process.env): LlmConfig { geminiKey, groqKey, geminiModel, groqModel, maxOutputTokens, dailyCallCap, disabled }`. Defaults: models `gemini-3.8-flash` and `qwen/qwen3.8-27b`, `maxOutputTokens` 600 (accepted 200 to 1200), `dailyCallCap` 300, kill switch `LLM_DISABLED === '1'`. The only module that reads the environment.
- `createBudget({ cap, disabled, now })`: `isDisabled()`, `tryTake()`; in-memory counter reset at UTC midnight.
- `createGeminiProvider({ apiKey, model, fetchImpl? })`: POST `https://generativelanguage.googleapis.com/v1beta/models/<model>:generateContent`, header `x-goog-api-key`; body `systemInstruction`, `contents[{role:'user', parts:[{text}]}]`, `generationConfig { responseMimeType: 'application/json', responseJsonSchema?, maxOutputTokens, temperature: 0.2, thinkingConfig { thinkingLevel: 'low' } }`. Reads `candidates[0]` text parts, skipping thought parts; `MAX_TOKENS` is `truncated`, other non-STOP finish reasons are `refused`.
- `createGroqProvider({ apiKey, model, fetchImpl? })`: POST `https://api.groq.com/openai/v1/chat/completions`, `Authorization: Bearer`; body `messages` (string content), `temperature: 0.2`, `max_completion_tokens`, `response_format: json_object`, `reasoning_effort: 'none'`, `reasoning_format: 'hidden'`. Finish reason `length` is `truncated`; anything but `stop` is `refused`.
- Both adapters: key only in a header, request and raw error text never returned, an abort is `timeout`, never throw.
- `createWhyCache`, `makeCacheKey` (`lib/llm/cache.ts`): recommend-specific.

### lib/readLimited

`readLimited(body: ReadableStream<Uint8Array> | null, { maxBytes = 32768, signal? }): Promise<{ ok: true; text } | { ok: false; error: 'too_large' | 'aborted' }>`. Counts bytes actually read chunk by chunk, ignores `Content-Length`, stops at the limit, honours an abort signal, and DECODES the bytes as UTF-8 text, so it is not a binary reader.

### lib/recommendInput

`parseRecommendBody(text)` and `cleanRecommendBody(body)` return `{ ok: true, analysis: CleanAnalysis, budgetTier } | { ok: false, code }`; `ZONE_CODES`, `ZoneCode`, `CleanConcern`, `CleanAnalysis { skin_type, concerns, sensitivity_flags, summary }`, `InputErrorCode`. Lenient: drops, does not reject, unknown values.

### lib/recommendService

`handleRecommend({ body: ReadResult, startedAt }, deps): Promise<{ status, body }>`, `createRecommendDeps({ catalogue, env?, fetchImpl?, now?, setTimer?, log? })`, `DEADLINE_MS = 4500`, `consoleLog`, `timeoutTimer`, log-line types (`SummaryLogLine`, `AttemptLogLine`). `RecommendDeps` holds `providers`, `catalogue`, `cache`, `budget`, `maxOutputTokens`, `now`, `setTimer`, `log`.

### lib/recommendWhy (not read in full this run)

`buildPrompt`, `readWhyAnswer`, `templateSentence`, `WHY_JSON_SCHEMA`, `CLAIM_WORDS` (medical-claim word list). Prompt tells the model that text inside `<untrusted_summary>` tags is data.

---

## Internal Pure Library APIs

### lib/recommendClient (browser-side)

`getRecommendations(analysis, choice)` posts to `/api/recommend`, returns `{ products }`, and throws `RecommendError(message, status, code?)` (status 0 for a network failure; code only for a 4xx). Imports nothing server-only (pinned by `recommendSecurity.test.ts`). Only the header and error class were read this run.

### lib/recommendations

- `BudgetChoice` (`'all' | PriceTier`), `RecommendedProduct` (`CatalogueProduct & { why }`), `RecommendAnalysis`, `DEFAULT_BUDGET` (`'all'`), `MAX_PRODUCTS` (6), `EMPTY_STEP_NOTE`, `BUDGET_OPTIONS` (value, label, band), `STEP_LABELS`, `StepSection`.
- `formatPrice(price_inr)`: `₹` plus en-IN separators.
- `buildStepSections(products)`: always four sections in step order, six products at most, each with `empty`.
- `outOfTierLabel(product, choice)`: the product's real price band, or null.
- `needsDermatologistBanner({ referral_flag, concerns })`: true for the flag or any `severe` concern.
- **`productImageSrc(product)`**: returns the `image_url` if it matches `IN_APP_PATH = /^\/(?![/\\])[^\s?]*$/` (in-app path), else `null`. **This rejects all absolute `https://` URLs.** The fix is to also accept URLs matching `^https?://`.

### lib/catalogue

- `PRODUCT_STEPS`, `PRICE_TIERS`, `SKIN_TYPES`, `CONCERN_TYPES` (as const) and their union types.
- `CatalogueProduct { id, name, brand, step, price_inr, tier, skin_types, key_ingredients, all_ingredients, targets, fragrance_free, image_url?, time_of_day?, step_order? }`, `Catalogue`.
- `tierForPrice(price_inr)` — under 500 budget, 500 to 1500 mid, above 1500 premium.
- `image_url` is optional (`string | undefined`). No URL format validation is applied by the type.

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

Pure post-check (B6, SPEC §13 T5): flags any catalogue-wide ingredient term in the text that is not in this product's `all_ingredients`. It makes no AI call. It does not check product names, brands, numbers or sentence count.

### Environment variables

Read only in `lib/llm/config.ts`. `.env.example` (names only; values empty) documents seven server-only variables: `GEMINI_API_KEY`, `GROQ_API_KEY`, `GEMINI_MODEL`, `GROQ_MODEL`, `LLM_MAX_OUTPUT_TOKENS`, `LLM_DAILY_CALL_CAP`, `LLM_DISABLED`. `recommendSecurity.test.ts` bans any `NEXT_PUBLIC_*KEY|SECRET|TOKEN` name in `app/`, `lib/` and `.env.example`. `.env.local` is gitignored and was not opened. An analyze route needs a vision-capable model name; `GEMINI_MODEL`/`GROQ_MODEL` currently configure the recommend call.

### lib/consent

`CONSENT_KEY`, `NOTICE_VERSION` ('v2'), `CONSENT_NOTICE`, `giveConsent`, `hasConsent`, `clearConsent` over a `ConsentStorage` interface (`getItem`, `setItem`, `removeItem`). The notice lines say the photo is not stored, is used for this one analysis and discarded, is never shared publicly, is never used to train AI models, and that results are cosmetic guidance that may be inaccurate.

### lib/pages

`PAGES: Record<PageKey, PageContent>`; `PageKey` is `'faq' | 'about' | 'terms' | 'disclaimer' | 'privacy'`; `PageContent { title: string; intro: string; sections: PageSection[] }`; `PageSection { heading: string; body: string[] }`. `PAGES.privacy` spreads `CONSENT_NOTICE` into its one section; `PAGES.about` builds its maker text from `COPYRIGHT_OWNER`.

### data/catalogue.json (refreshed 2026-12-17)

**63 products** (up from 44 in prior scan). Breakdown:

| Step | Count |
|---|---|
| cleanser | 12 (c001–c012) |
| treatment | 32 (t001–t032) |
| moisturiser | 10 (m001–m010) |
| sunscreen | 9 (s001–s009) |

**26 products now have `image_url` values, all absolute `https://` URLs.** Products without `image_url`: the remaining 37 (the original mid-tier, premium and several budget entries still lack one). External hosts across the 26 URLs: `scdn.speedsize.com` (Minimalist), `www.cetaphil.in`, `www.ceraveindia.com`, `images.ctfassets.net` (Neutrogena/Contentful), `www.laroche-posay.co.in`, `theordinary.com`, `plumgoodness.com`, `www.dotandkey.com`, `www.paulaschoice.in`, `www.cosrx.com`, `onemg.gumlet.io`, `images-static.nykaa.com` (Bioderma), `www.reequil.com`.

New fields added to some entries: `time_of_day?: ('AM' | 'PM')[]` and `step_order?: number`. `lib/catalogue.ts` already typed these as optional fields in `CatalogueProduct`. The validator `scripts/validateCatalogue.ts` ignores unknown fields.

### scripts/validateCatalogue

`npm run validate:catalogue`, optional file path argument; exit code 1 and a list on any error. `image_url` may be absent; when present it must be a string, with no check for empty text, URL form or file existence. Unknown fields are ignored, not rejected.

## Internal Browser APIs and State

### lib/faceCheck

Client-side only, lazy-loaded. Both models are fetched at runtime from jsdelivr (WASM, `@latest`) and googleapis.
- `checkFace(file): Promise<FaceCheckResult>`: MediaPipe `FaceDetector` (BlazeFace Short Range, `lib/faceCheck.ts:64`); `{ ok: true }` for exactly one face, else `{ ok: false; reason: 'no_face' | 'multiple_faces' }`.
- `analyzeSkinFromFile(file): Promise<{ analysis: SkinAnalysis; landmarks }>` (`:484`) and `analyzeSkinFromLandmarks`, `detectFaceLandmarks`: FaceLandmarker (`numFaces: 1`, VIDEO running mode) plus pixel sampling over zone landmark ranges (`ZONE_LANDMARKS`).
- `SkinAnalysis` (`:74-83`): `skin_type` (oily/dry/combination/normal), `skin_color` string, `acne`, `pores`, `dark_spots`, `redness`, `swellness` each `{ present, severity, zones: string[] }`, `confidence`. Not the SPEC §8 shape: no `photo_quality`, `concerns[]`, `sensitivity_flags`, `referral_flag`, `summary`; `pores` and `swellness` are not §8 concern types.

### lib/resizeImage — `resizeImage(file: File, maxPx?: number): Promise<Blob>`

Client-side only. `createImageBitmap` + `OffscreenCanvas`, default `maxPx = 1024`, JPEG at 0.92 (`lib/resizeImage.ts:6-14`); always JPEG output. Pure `calcScale(width, height, maxPx)` exported for unit tests (never scales up).

### lib/qualityMessages — constants

`PhotoQualityReason` (`too_dark`, `blurry`, `face_not_visible`, `multiple_faces`, `filter_detected`), `QUALITY_MESSAGES: Record<PhotoQualityReason, string>`, `FaceCheckError` (`no_face`, `multiple_faces`), `FACE_CHECK_MESSAGES: Record<FaceCheckError, string>`. No import; usable on the server. There is no message for an API error code and none for the SPEC §8 `null` reason.

### lib/cameraCapture

Browser-only camera-capture helper used by the upload page's camera path; covered by `__tests__/cameraCapture.test.ts`.

### sessionStorage contract

- `df_analysis`: the analysis JSON. Written at `app/upload/page.tsx:206` before the `usable` check, read by the report page (`app/report/page.tsx:49`, unguarded `JSON.parse`) and the recommendations page (`app/recommendations/page.tsx:28`) without validation.
- `df_skin_analysis`: optional browser-side result. Written at `app/upload/page.tsx:208`, read by the report page only (`:56`).
- `df_consent`: the consent entry (`lib/consent.ts`); cleared at `app/upload/page.tsx:202` as the request goes out.
- The chosen budget is page state only; it is not stored.

## Error Format

SPEC.md §11 defines `{ "error": { "code": "...", "message": "..." } }`. `/api/recommend` implements it with a fixed code table; `/api/analyze` does not. The upload page shows a generic "Something went wrong" on any non-ok response and does not parse structured error codes. The recommendations page distinguishes `RecommendError` status and code (not re-read in detail this run).
