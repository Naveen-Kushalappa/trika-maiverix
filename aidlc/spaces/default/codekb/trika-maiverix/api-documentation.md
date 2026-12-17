# API Documentation — trika-maiverix (Daily Face)

## Page Routes

| Route | File | Notes |
|---|---|---|
| `/` | `app/page.tsx` | DailyFace homepage: hero + `btn-get-started` to `/consent`; `section#how-it-works` from `HowItWorks` |
| `/consent` | `app/consent/page.tsx` | consent notice, continues to `/upload/guide` |
| `/upload/guide` | `app/upload/guide/page.tsx` | behind `ConsentGuard` |
| `/upload` | `app/upload/page.tsx` | behind `ConsentGuard` |
| `/report` | `app/report/page.tsx` | shows "No analysis found" only if both `df_analysis` and `df_skin_analysis` are empty; `recommendations-link` to `/recommendations` when there is an AI result |
| `/recommendations` | `app/recommendations/page.tsx` | needs `df_analysis`; not behind `ConsentGuard`; no URL parameters |
| `/faq`, `/about`, `/terms`, `/disclaimer`, `/privacy` | `app/<name>/page.tsx` | Static server pages via `ContentPage`; `metadata.title` `<Name> | DailyFace`; test ids `page-faq` etc. |

There is no `/privacy-policy` route; the privacy text is at `/privacy`, titled "Privacy".

Header links (from `lib/site.ts`): About Us `/about`, Privacy `/privacy`, Get started `/consent` (button). Footer links: FAQ, Privacy, About Us, Terms & Conditions, Disclaimer, Get Started. Each link has a `testId` (`nav-*`, `footer-*`).

## Implemented Endpoints

### POST /api/analyze

**File**: `app/api/analyze/route.ts`; logic in `lib/analyzeService.ts` and `lib/analyzeUpload.ts` (verified at 4bf6751). No authentication and no server-side consent check.

**Request**: `multipart/form-data` with field `front` (JPEG or PNG, judged from the first bytes; 4 MB for the whole body). `left` and `right` from SPEC §11 are not read. The old `?fail=quality` switch is gone.

**Response, usable photo (200)**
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

**Response, unusable photo (also 200)**: always this fixed shape; only `reason` changes.
```json
{
  "photo_quality": { "usable": false, "reason": "filter_detected" },
  "skin_type": null,
  "concerns": [],
  "sensitivity_flags": [],
  "referral_flag": false,
  "confidence": "low",
  "summary": null
}
```

**Errors** (`{ "error": { "code", "message" } }`, fixed messages from `lib/qualityMessages.ts`)

| Code | Status | When |
|---|---|---|
| `invalid_photo` | 400 | Missing, unreadable, wrong content type, not a JPEG or PNG |
| `payload_too_large` | 413 | Body over 4 MB |
| `analysis_unavailable` | 503 | Kill switch, no key, or no valid answer in two attempts |
| `analysis_busy` | 503 | Daily cap reached (150 provider calls by default) |
| `internal_error` | 500 | Unexpected exception |

**Behaviour limits**: 18 s deadline from the handler start; Gemini up to 12 s, Groq up to 6 s with at least 3 s left; at most two attempts; results are never cached. One log line per request (`source`, `outcome`, `attempts`, `ms`) and one per failed attempt. An unusable photo is logged as `unusable_photo` without its reason.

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

SPEC §8's JSON example omits `summary`; §11 adds it. The unusable shape uses `skin_type: null`, which the §8 table does not list.

**Client handling** (`lib/analyzeOutcome.ts`, used by `app/upload/page.tsx:274-297`)

| Answer | Decision | Consent |
|---|---|---|
| 200 with `usable: false` | `retake` with the reason's message, or a generic one for an unknown reason | Cleared |
| 200 with a valid usable analysis | `report`: store and open `/report` | Cleared |
| Error status, network failure, 22 s timeout, unreadable or invalid body | `error` with the page's own message and "Try again" | Kept |

### Filter signal and the contract

- `filter_detected` is already an allowed `photo_quality.reason` (`SPEC.md:154`).
- SPEC §8 shows `usable: true` with `reason: null` as its example. No sentence says the reason must be null for a usable photo. `{ "usable": true, "reason": "filter_detected" }` therefore needs no new field or value.
- That combination is not produced today. The rule against it is in the prompt (`lib/analyzePrompt.ts:25-26`, `:36`), the `UsableAnalysis` type (`lib/contract.ts:55`), the validator's output (`lib/contract.ts:170`) and `__tests__/contract.test.ts:171-183`.
- The model's JSON schema already permits it (`lib/analyzePrompt.ts:65-72`).
- SPEC US-3 AC2 links the reason to retake guidance only when `usable` is false.
- A new field or value would break the freeze.

### POST /api/recommend

**File**: `app/api/recommend/route.ts` (B4, delivered); logic in `lib/recommendService.ts`.

**Request**: JSON `{ "analysis": {...}, "budget_tier"?: "budget" | "mid" | "premium" | "all", "allergies"?: string[] }`. The body is read with `readLimited` (32 KB, abortable) inside a 4.5 s abort timer that starts when the handler starts. `lib/recommendInput.ts` requires `analysis.skin_type` in `SKIN_TYPES` and, if present, `concerns` to be an array; it drops unknown concern types, severities, zones and flags, sorts, and keeps at most 9 concerns and a 500-character `summary`. `photo_quality`, `confidence` and `referral_flag` are dropped. `budget_tier` absent or `"all"` means none. `allergies` keeps only ids from the closed list in `lib/userEdits.ts`.

**Response**: `200 { "products": [{ ...catalogueItem, "why": string, "outside_budget": boolean }] }`. The full `CatalogueProduct` entry is spread into each product, so `image_url` (when present in the catalogue) is included in the response. A provider failure, a slow provider, the daily cap or the kill switch never fails the request: template sentences fill in.

**Errors** (fixed messages in `lib/recommendService.ts`): `400 invalid_json`, `400 invalid_analysis`, `400 invalid_budget_tier`, `413 payload_too_large`, `500 internal_error`, all as `{ "error": { "code", "message" } }`.

**Behaviour limits**: providers tried in order Gemini (max 2500 ms) then Groq (max 1500 ms, only with 500 ms left), each at most once, each call counted by `budget.tryTake()`; a complete AI answer is cached 10 minutes (max 100 entries, HMAC key over the cleaned analysis, the allergies and the tier). One log line per call with only closed-union fields. Detail in `component-inventory.md` (recommendService, llmProviderLayer).

### Analysis contract (SPEC §8) as typed in code

- `lib/contract.ts` holds the vocabularies, the `UsableAnalysis` and `UnusableAnalysis` types and the strict validator. It is hand-written; zod is not used.
- Other versions still exist: `Analysis` in `app/report/page.tsx` (loose strings, no `photo_quality`), `RecommendAnalysis` in `lib/recommendations.ts` (same), `AnalysisInput` in `lib/recommend.ts`, and `CleanAnalysis` in `lib/recommendInput.ts` (no `confidence`, `referral_flag` or `photo_quality`).

---

## Internal Server APIs (lib)

### lib/contract (shared with the browser)

- `validateAnalysis(value): { ok: true; analysis } | { ok: false }`, `parseAnalysis(text)`, `isUsable(analysis)`, `qualityFail(reason)`; never throw.
- `SEVERITIES`, `ZONES`, `SENSITIVITY_FLAGS`, `CONFIDENCES`, `PHOTO_QUALITY_REASONS`, `MAX_CONCERNS` (9), `MAX_ZONES` (7), and re-exported `SKIN_TYPES`, `CONCERN_TYPES`.
- `usable: false` needs one of the five reasons and returns the fixed shape. `usable: true` with a known reason keeps the analysis and drops the reason; with an unknown reason the answer is invalid.

### lib/analyzeService

`handleAnalyze({ photo, startedAt }, deps): Promise<{ status, body }>`, `createAnalyzeDeps(options?)`, `ANALYZE_DEADLINE_MS = 18000`, `ANALYZE_MAX_OUTPUT_TOKENS = 1500`, log-line types. `AnalyzeSummaryOutcome`: `ok`, `unusable_photo`, `invalid`, `timeout`, `error`, `disabled`, `capped`, `refused`.

### lib/analyzeUpload, lib/analyzePrompt, lib/analyzeSummary

- `readPhoto(request, { maxBytes?, signal? }): Promise<PhotoResult>`, `sniffImageType(bytes)`, `MAX_PHOTO_BYTES`.
- `buildAnalyzePrompt(): { system, user }` takes no arguments on purpose; `ANALYSIS_JSON_SCHEMA`.
- `checkSummary(summary, result): SummaryProblem | null`, `templateSummary(result)`, `settleSummary(analysis)`, `MAX_SUMMARY_CHARS = 600`.

### lib/llm (provider layer, server-only)

- `ProviderRequest { system; user; maxOutputTokens; signal; jsonSchema?; image?: { mimeType, base64 }; temperature? }`; `ProviderResult = { ok: true; text } | { ok: false; kind }`; `LlmProvider { name: 'gemini' | 'groq'; enabled: boolean; generateJson(request): Promise<ProviderResult> }`; `FetchLike`.
- `PROVIDER_ERROR_KINDS`: `no_key`, `timeout`, `http_error`, `bad_json`, `truncated`, `refused`.
- `readLlmConfig(env = process.env): LlmConfig { geminiKey, groqKey, geminiModel, groqModel, maxOutputTokens, dailyCallCap, analyzeDailyCap, disabled }`. Defaults: models `gemini-3.8-flash` and `qwen/qwen3.8-27b`, `maxOutputTokens` 600 (accepted 200 to 1200), `dailyCallCap` 300, `analyzeDailyCap` 150, kill switch `LLM_DISABLED === '1'`. Within the provider layer, the only module that reads the environment.
- `createBudget({ cap, disabled, now })`: `isDisabled()`, `tryTake()`; in-memory counter reset at UTC midnight.
- `createGeminiProvider({ apiKey, model, fetchImpl? })`: POST `https://generativelanguage.googleapis.com/v1beta/models/<model>:generateContent`, header `x-goog-api-key`; the picture goes first as an `inlineData` part; `generationConfig { responseMimeType: 'application/json', responseJsonSchema?, maxOutputTokens, temperature (default 0.2), thinkingConfig { thinkingLevel: 'low' } }`. Reads `candidates[0]` text parts, skipping thought parts; `MAX_TOKENS` is `truncated`, other non-STOP finish reasons are `refused`.
- `createGroqProvider({ apiKey, model, fetchImpl? })`: POST `https://api.groq.com/openai/v1/chat/completions`, `Authorization: Bearer`; `messages` content is a string, or text plus an `image_url` data URL when there is a picture; `response_format: json_object` (the schema is not sent), `reasoning_effort: 'none'`, `reasoning_format: 'hidden'`. Finish reason `length` is `truncated`; anything but `stop` is `refused`.
- Both adapters: key only in a header, request and raw error text never returned, an abort is `timeout`, never throw.
- `createWhyCache`, `makeCacheKey` (`lib/llm/cache.ts`): recommend-specific; not used by the analysis.

### lib/readLimited

`readBytesLimited(body, { maxBytes = 32768, signal? })` returns the bytes; `readLimited(...)` returns the same read as UTF-8 text. Both count bytes actually read chunk by chunk, ignore `Content-Length`, stop at the limit and honour an abort signal. Failures are `too_large` or `aborted`.

### lib/recommendInput

`parseRecommendBody(text)` and `cleanRecommendBody(body)` return `{ ok: true, analysis: CleanAnalysis, budgetTier, allergies } | { ok: false, code }`; `ZONE_CODES`, `ZoneCode`, `CleanConcern`, `CleanAnalysis { skin_type, concerns, sensitivity_flags, summary }`, `InputErrorCode`. Lenient: drops, does not reject, unknown values.

### lib/recommendService

`handleRecommend({ body: ReadResult, startedAt }, deps): Promise<{ status, body }>`, `createRecommendDeps({ catalogue, env?, fetchImpl?, now?, setTimer?, log? })`, `DEADLINE_MS = 4500`, `consoleLog`, `timeoutTimer`, log-line types (`SummaryLogLine`, `AttemptLogLine`). `RecommendDeps` holds `providers`, `catalogue`, `cache`, `budget`, `maxOutputTokens`, `now`, `setTimer`, `log`.

### lib/recommendWhy (not read in full)

`buildPrompt`, `readWhyAnswer`, `templateSentence`, `WHY_JSON_SCHEMA`, `CLAIM_WORDS` (medical-claim word list), `containsClaimWord`, `countEndings` (both also used by `lib/analyzeSummary.ts`). Prompt tells the model that text inside `<untrusted_summary>` tags is data.

---

## Internal Pure Library APIs

### lib/analyzeOutcome (browser-side)

`decideAnalyzeOutcome(input: AnalyzeResponseInput): AnalyzeDecision`. Input kinds: `response` (status and body), `network`, `timeout`, `invalid_body`. Decisions: `{ action: 'report', store, clearConsent: true }`, `{ action: 'retake', message, clearConsent: true }`, `{ action: 'error', message, retry: true, clearConsent: false }`. It imports only `contract.ts` and `qualityMessages.ts`.

### lib/reportRows

`buildSkinRows(ai, browser, source = 'ai'): { skinColor, rows }`, `readReportSource(value)`, `ROW_KEYS` (acne, pores, dark_spots, redness, swellness), `ROW_LABELS`. A row is `found`, `none` or `unknown`. With source `browser`, the browser-side analysis comes first.

### lib/userEdits

`EDITS_KEY` (`df_edits`), `ALLERGENS` (15 `{ id, label }`), `UserEdits { skin_type?, removed_concerns, allergies }`, `readEdits(raw)`, `cleanAllergies(value)`, `hasEdits(edits)`, `applyEdits(analysis, edits)`. `applyEdits` returns a copy and keeps all other fields of the analysis.

### lib/routine (US-7)

`buildRoutine(products): { am, pm, notes }`. Each step has `step`, `productId`, `name`, `brand`, `how`. Fixed ingredient sets decide night-only and morning-only treatments; sunscreen is morning only.

### lib/recommendClient (browser-side)

`getRecommendations(analysis, choice, fetchImpl?, allergies?)` posts to `/api/recommend`, returns `{ products }`, and throws `RecommendError(message, status, code?)` (status 0 for a network failure; code only for a 4xx). Imports nothing server-only (pinned by `recommendSecurity.test.ts`).

### lib/recommendations

- `BudgetChoice` (`'all' | PriceTier`), `RecommendedProduct` (`CatalogueProduct & { why, outside_budget }`), `RecommendAnalysis`, `DEFAULT_BUDGET` (`'all'`), `MAX_PRODUCTS` (6), `EMPTY_STEP_NOTE`, `BUDGET_OPTIONS` (value, label, band), `STEP_LABELS`, `StepSection`.
- `formatPrice(price_inr)`: `₹` plus en-IN separators.
- `buildStepSections(products)`: always four numbered sections in step order, six products at most, each with `empty`.
- `outOfTierLabel(product, choice)`: the product's real price band when `outside_budget` is true, or null.
- `needsDermatologistBanner({ referral_flag, concerns })`: true for the flag or any `severe` concern. Used by the recommendations page, not by the report.
- `productImageSrc(product)`: the `image_url` when it is an in-app path or an absolute `http(s)://` URL, else null.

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

Provider settings are read only in `lib/llm/config.ts`. `.env.example` (names only; values empty) documents eight server-only variables: `GEMINI_API_KEY`, `GROQ_API_KEY`, `GEMINI_MODEL`, `GROQ_MODEL`, `LLM_MAX_OUTPUT_TOKENS`, `LLM_DAILY_CALL_CAP`, `LLM_ANALYZE_DAILY_CAP`, `LLM_DISABLED`. One public display flag, `NEXT_PUBLIC_REPORT_SOURCE` (`browser` shows the browser-side analysis first), is read in `app/report/page.tsx:46`. `recommendSecurity.test.ts` bans any `NEXT_PUBLIC_*KEY|SECRET|TOKEN` name in `app/`, `lib/` and `.env.example`. `.env.local` is gitignored and was not opened. The same `GEMINI_MODEL`/`GROQ_MODEL` serve both routes.

### lib/consent

`CONSENT_KEY`, `NOTICE_VERSION` ('v2'), `CONSENT_NOTICE`, `giveConsent`, `hasConsent`, `clearConsent` over a `ConsentStorage` interface (`getItem`, `setItem`, `removeItem`). The notice lines say the photo is not stored, is used for this one analysis and discarded, is never shared publicly, is never used to train AI models, and that results are cosmetic guidance that may be inaccurate.

### lib/pages

`PAGES: Record<PageKey, PageContent>`; `PageKey` is `'faq' | 'about' | 'terms' | 'disclaimer' | 'privacy'`; `PageContent { title; intro?; sections: PageSection[] }`; `PageSection { heading; body: string[]; list?: 'bullets' | 'numbers'; link?: { text, href } }`. `PAGES.privacy` spreads `CONSENT_NOTICE` into its one section.

### data/catalogue.json (refreshed 2026-12-17)

**63 products**. Breakdown:

| Step | Count |
|---|---|
| cleanser | 12 (c001–c012) |
| treatment | 32 (t001–t032) |
| moisturiser | 10 (m001–m010) |
| sunscreen | 9 (s001–s009) |

**26 products have `image_url` values, all absolute `https://` URLs.** Products without `image_url`: the remaining 37. External hosts across the 26 URLs: `scdn.speedsize.com` (Minimalist), `www.cetaphil.in`, `www.ceraveindia.com`, `images.ctfassets.net` (Neutrogena/Contentful), `www.laroche-posay.co.in`, `theordinary.com`, `plumgoodness.com`, `www.dotandkey.com`, `www.paulaschoice.in`, `www.cosrx.com`, `onemg.gumlet.io`, `images-static.nykaa.com` (Bioderma), `www.reequil.com`.

Optional fields on some entries: `time_of_day?: ('AM' | 'PM')[]` and `step_order?: number`, typed in `lib/catalogue.ts`. The validator `scripts/validateCatalogue.ts` ignores unknown fields.

### scripts/validateCatalogue

`npm run validate:catalogue`, optional file path argument; exit code 1 and a list on any error. `image_url` may be absent; when present it must be a string, with no check for empty text, URL form or file existence. Unknown fields are ignored, not rejected.

## Internal Browser APIs and State

### lib/faceCheck

Client-side only, lazy-loaded. Both models are fetched at runtime from jsdelivr (WASM, `@latest`) and googleapis.
- `checkFace(file): Promise<FaceCheckResult>`: MediaPipe `FaceDetector` (BlazeFace Short Range, `lib/faceCheck.ts:64`); `{ ok: true }` for exactly one face, else `{ ok: false; reason: 'no_face' | 'multiple_faces' }`. It does not judge light, sharpness or filters.
- `analyzeSkinFromFile(file): Promise<{ analysis: SkinAnalysis; landmarks }>` (`:484`) and `analyzeSkinFromLandmarks`, `detectFaceLandmarks`: FaceLandmarker (`numFaces: 1`, VIDEO running mode) plus pixel sampling over zone landmark ranges (`ZONE_LANDMARKS`).
- `SkinAnalysis` (`:74-83`): `skin_type` (oily/dry/combination/normal), `skin_color` string, `acne`, `pores`, `dark_spots`, `redness`, `swellness` each `{ present, severity, zones: string[] }`, `confidence`. Not the SPEC §8 shape: no `photo_quality`, `concerns[]`, `sensitivity_flags`, `referral_flag`, `summary`; `pores` and `swellness` are not §8 concern types.

### lib/resizeImage — `resizeImage(file: File, maxPx?: number): Promise<Blob>`

Client-side only. `createImageBitmap` + `OffscreenCanvas`, default `maxPx = 1024`, JPEG at 0.92 (`lib/resizeImage.ts:6-14`); always JPEG output. Pure `calcScale(width, height, maxPx)` exported for unit tests (never scales up).

### lib/qualityMessages — constants

- `PhotoQualityReason` (five codes) and `QUALITY_MESSAGES`. `filter_detected` reads "Your photo appears to have a filter applied. Please use an unfiltered photo."
- `GENERIC_RETAKE_MESSAGE` for an unknown reason.
- `AnalyzeErrorCode` (five codes), `ANALYZE_ERROR_MESSAGES`, `ANALYZE_FALLBACK_MESSAGES` (`network`, `timeout`, `invalid_body`).
- `FaceCheckError` (`no_face`, `multiple_faces`), `FACE_CHECK_MESSAGES`.
- No import; usable on the server. Every quality message is written for a retake.

### lib/cameraCapture

Browser-only camera-capture helper used by the upload page's camera path; covered by `__tests__/cameraCapture.test.ts`.

### sessionStorage contract

- `df_analysis`: the validated §8 object plus `summary`, `photo_quality` included. Written only for a usable photo (`app/upload/page.tsx:280`); read by the report page (`app/report/page.tsx:70-73`) and the recommendations page (`app/recommendations/page.tsx:32-35`) with an unguarded `JSON.parse`.
- `df_skin_analysis`: optional browser-side result. Written at `app/upload/page.tsx:283`, read by the report page only. An older value is not removed when the new read fails.
- `df_edits`: the user's edits. Removed at `app/upload/page.tsx:281` for each new result, written by the report page, read by both pages through `readEdits`.
- `df_consent`: the consent entry (`lib/consent.ts`); cleared at `app/upload/page.tsx:276` once the server has answered about the photo.
- The chosen budget is page state only; it is not stored.

## Error Format

SPEC.md §11 defines `{ "error": { "code": "...", "message": "..." } }`. Both routes implement it with fixed code tables. The upload page maps the code to its own copy of the message and ignores the server's text. The recommendations page treats `invalid_analysis` as "retake your photo" and everything else as "try again".
