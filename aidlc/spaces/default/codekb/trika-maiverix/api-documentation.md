# API Documentation — trika-maiverix (Daily Face)

## Page Routes

| Route | File | Notes |
|---|---|---|
| `/` | `app/page.tsx` | DailyFace homepage: hero + `btn-get-started` to `/consent`; `section#how-it-works` from `HowItWorks` |
| `/consent` | `app/consent/page.tsx` | consent notice, continues to `/upload/guide` |
| `/upload/guide` | `app/upload/guide/page.tsx` | behind `ConsentGuard`; five static photo tips |
| `/upload` | `app/upload/page.tsx` | behind `ConsentGuard`; camera locked to rear camera (bug) |
| `/report` | `app/report/page.tsx` | shows "No analysis found" if `df_analysis` is empty; `recommendations-link` to `/recommendations` |
| `/recommendations` | `app/recommendations/page.tsx` | same empty state; not behind `ConsentGuard`; no URL parameters |
| `/faq`, `/about`, `/terms`, `/disclaimer`, `/privacy` | `app/<name>/page.tsx` | Static server pages via `ContentPage`; `metadata.title` `<Name> | DailyFace`; test ids `page-faq` etc. |

There is no `/privacy-policy` route; the privacy text is at `/privacy`, titled "Privacy".

Header links (from `lib/site.ts`): About Us `/about`, Privacy `/privacy`, Get started `/consent` (button). Footer links: FAQ, Privacy, About Us, Terms & Conditions, Disclaimer, Get Started. Each link has a `testId` (`nav-*`, `footer-*`).

## Implemented Endpoints

### POST /api/analyze

> Stale since PR #13: the route is now a wrapper over `lib/analyzeService.ts` and `lib/analyzeUpload.ts`. The stub description below is from a80ea8f.

**File**: `app/api/analyze/route.ts`
**Status**: Real since PR #13 (not re-read this run; prior description is preserved).

**Request** (as the upload page sends it, `app/upload/page.tsx:285` at c1e709a)
- Content-Type: `multipart/form-data`
- Field `front` (required by SPEC §11): the resized JPEG blob, file name `front.jpg` (longest edge ≤ 1024 px, quality 0.92)
- Fields `left`, `right` (optional in SPEC §11): never sent by the page

**Client handling** (`app/upload/page.tsx:sendPhoto`, updated at c1e709a): a 22 s client timeout (`ANALYZE_CLIENT_TIMEOUT_MS`); outcome delegated to `decideAnalyzeOutcome` from `lib/analyzeOutcome`. The function returns `{ action, message, clearConsent }`. Consent is cleared only when `clearConsent` is true (after the server responds). `action: 'report'` stores the analysis and navigates; `action: 'retake'` / `action: 'retry'` shows the appropriate button in the error panel.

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

### POST /api/recommend

**File**: `app/api/recommend/route.ts` (B4, delivered); logic in `lib/recommendService.ts`.

**Request**: JSON `{ "analysis": {...}, "budget_tier"?: "budget" | "mid" | "premium" | "all" }`. The body is read with `readLimited` (32 KB, abortable) inside a 4.5 s abort timer. `lib/recommendInput.ts` requires `analysis.skin_type` in `SKIN_TYPES` and, if present, `concerns` to be an array; it drops unknown concern types, severities, zones and flags, sorts, and keeps at most 9 concerns and a 500-character `summary`. `budget_tier` absent or `"all"` means none.

**Response**: `200 { "products": [{ ...catalogueItem, "why": string, "outside_budget": boolean }] }`. The full `CatalogueProduct` entry is spread into each product, so `image_url` (when present in the catalogue) is included in the response.

**Errors** (fixed messages, `lib/recommendService.ts:89-95`): `400 invalid_json`, `400 invalid_analysis`, `400 invalid_budget_tier`, `413 payload_too_large`, `500 internal_error`, all as `{ "error": { "code", "message" } }`.

**Behaviour limits**: providers tried in order Gemini (max 2500 ms) then Groq (max 1500 ms, only with 500 ms left), each at most once, each call counted by `budget.tryTake()`; a complete AI answer is cached 10 minutes (max 100 entries, HMAC key).

**Image URL note**: `image_url` is optional in `CatalogueProduct`. When present in `data/catalogue.json`, it is an absolute `https://` URL. The route passes it through unchanged. `ProductImage` on the client currently does not display it because `productImageSrc` in `lib/recommendations.ts` rejects all non-in-app-path URLs (see `architecture.md`, Product Image Display).

### Analysis contract (SPEC §8) as typed in code

- SPEC §8 fields: `photo_quality{usable, reason}`, `skin_type`, `concerns[{type, severity, zones}]`, `sensitivity_flags`, `referral_flag`, `confidence`; §11 adds `summary`.
- No shared type or validator exists (PLAN A1 open: no `lib/contract.ts`, no `mocks/`, no zod in `package.json`). Local versions: `Analysis` in `app/report/page.tsx` (loose strings), `RecommendAnalysis` in `lib/recommendations.ts`, `AnalysisInput` in `lib/recommend.ts`, and `CleanAnalysis` in `lib/recommendInput.ts`.
- Reusable vocabularies: `SKIN_TYPES`, `CONCERN_TYPES` (`lib/catalogue.ts`), `ZONE_CODES` and `CleanSensitivityFlag` (`lib/recommendInput.ts`, server-only module), `SensitivityFlag` (`lib/ingredientMap.ts`), `Severity` (`lib/recommend.ts`), `PhotoQualityReason` (`lib/qualityMessages.ts`, isomorphic).

---

## Internal Server APIs (lib)

### lib/llm (provider layer, server-only)

- `ProviderRequest { system: string; user: string; maxOutputTokens: number; signal: AbortSignal; jsonSchema?: Record<string, unknown> }`; `ProviderResult = { ok: true; text } | { ok: false; kind }`; `LlmProvider { name: 'gemini' | 'groq'; enabled: boolean; generateJson(request): Promise<ProviderResult> }`; `FetchLike`. No image field.
- `PROVIDER_ERROR_KINDS`: `no_key`, `timeout`, `http_error`, `bad_json`, `truncated`, `refused`.
- `readLlmConfig(env = process.env): LlmConfig { geminiKey, groqKey, geminiModel, groqModel, maxOutputTokens, dailyCallCap, disabled }`. Defaults: models `gemini-3.8-flash` and `qwen/qwen3.8-27b`, `maxOutputTokens` 600, `dailyCallCap` 300, kill switch `LLM_DISABLED === '1'`.
- `createGeminiProvider({ apiKey, model, fetchImpl? })`: POST to Gemini API; body includes `systemInstruction`, `contents`, `generationConfig { responseMimeType: 'application/json', responseJsonSchema?, maxOutputTokens, temperature: 0.2, thinkingConfig { thinkingLevel: 'low' } }`.
- `createGroqProvider({ apiKey, model, fetchImpl? })`: POST to Groq API; body includes `messages`, `temperature: 0.2`, `max_completion_tokens`, `response_format: json_object`, `reasoning_effort: 'none'`, `reasoning_format: 'hidden'`.
- Both adapters: key only in a header, request and raw error text never returned, an abort is `timeout`, never throw.

### lib/readLimited

`readLimited(body: ReadableStream<Uint8Array> | null, { maxBytes = 32768, signal? }): Promise<{ ok: true; text } | { ok: false; error: 'too_large' | 'aborted' }>`. Counts bytes actually read, decodes as UTF-8 text; not a binary reader.

### lib/recommendInput

`parseRecommendBody(text)` and `cleanRecommendBody(body)` return `{ ok: true, analysis: CleanAnalysis, budgetTier } | { ok: false, code }`. Lenient: drops, does not reject, unknown values.

### lib/recommendService

`handleRecommend({ body: ReadResult, startedAt }, deps): Promise<{ status, body }>`, `createRecommendDeps({ catalogue, env?, fetchImpl?, now?, setTimer?, log? })`, `DEADLINE_MS = 4500`.

### lib/analyzeOutcome (new since b1238a8, not fully read)

`decideAnalyzeOutcome(input: AnalyzeResponseInput): { action: 'report' | 'retake' | 'retry' | 'general', message: string, store?: unknown, clearConsent: boolean }`. Called by `sendPhoto` in `app/upload/page.tsx` to centralise the outcome-to-UX mapping for the analyze route's response.

### lib/browserAnalysis (new since b1238a8, not fully read)

`chooseAnalysisPath(source: ReportSource, skin: BrowserSkin | undefined): { path: 'browser', analysis: unknown } | { path: 'server' }`. When `NEXT_PUBLIC_REPORT_SOURCE` is set to `'browser'` and the browser face analysis succeeded, the page skips the vision API call.

### lib/reportRows (new since b1238a8, not fully read)

`readReportSource(env: string | undefined): ReportSource`. Reads the `NEXT_PUBLIC_REPORT_SOURCE` env var. Used by the upload page at module load time.

---

## Internal Pure Library APIs

### lib/recommendClient (browser-side)

`getRecommendations(analysis, choice)` posts to `/api/recommend`, returns `{ products }`, and throws `RecommendError(message, status, code?)`.

### lib/recommendations

- `BudgetChoice` (`'all' | PriceTier`), `RecommendedProduct` (`CatalogueProduct & { why }`), `RecommendAnalysis`, `DEFAULT_BUDGET` (`'all'`), `MAX_PRODUCTS` (6), `EMPTY_STEP_NOTE`, `BUDGET_OPTIONS`, `STEP_LABELS`, `StepSection`.
- `formatPrice(price_inr)`: `₹` plus en-IN separators.
- `buildStepSections(products)`: always four sections in step order, six products at most.
- `outOfTierLabel(product, choice)`: the product's real price band, or null.
- `needsDermatologistBanner({ referral_flag, concerns })`: true for the flag or any `severe` concern.
- **`productImageSrc(product)`**: returns the `image_url` if it matches `IN_APP_PATH = /^\/(?![/\\])[^\s?]*$/` (in-app path), else `null`. **This rejects all absolute `https://` URLs.** The fix is to also accept URLs matching `^https?://`.

### lib/catalogue

- `PRODUCT_STEPS`, `PRICE_TIERS`, `SKIN_TYPES`, `CONCERN_TYPES` (as const) and their union types.
- `CatalogueProduct { id, name, brand, step, price_inr, tier, skin_types, key_ingredients, all_ingredients, targets, fragrance_free, image_url?, time_of_day?, step_order? }`, `Catalogue`.
- `tierForPrice(price_inr)` — under 500 budget, 500 to 1500 mid, above 1500 premium.

### lib/cameraCapture (re-read at c1e709a)

- `isCameraSupported(): boolean` — guards against Node.js.
- `openCamera(videoEl: HTMLVideoElement): Promise<MediaStream>` — calls `getUserMedia({ video: { facingMode: 'environment' }, audio: false })`. **`facingMode: 'environment'` is hard-coded.** This is the root cause of the camera-lock bug. The fix: accept a `facingMode: 'user' | 'environment'` parameter (default `'user'` for a selfie app), or change the hard-coded value.
- `captureFrame(videoEl): Promise<Blob>` — `OffscreenCanvas`, JPEG at 0.92.
- `stopStream(stream: MediaStream | null): void` — stops all tracks; safe to call with `null`.

### lib/consent

`CONSENT_KEY`, `NOTICE_VERSION` ('v2'), `CONSENT_NOTICE`, `giveConsent`, `hasConsent`, `clearConsent` over a `ConsentStorage` interface.

### lib/pages

`PAGES: Record<PageKey, PageContent>`; `PageKey` is `'faq' | 'about' | 'terms' | 'disclaimer' | 'privacy'`; `PageContent { title: string; intro: string; sections: PageSection[] }`; `PageSection { heading: string; body: string[] }`.

### data/catalogue.json (refreshed 2026-12-17)

**63 products**. Breakdown: cleanser 12, treatment 32, moisturiser 10, sunscreen 9. **26 products now have `image_url` values, all absolute `https://` URLs.** External hosts: `scdn.speedsize.com` (Minimalist), `www.cetaphil.in`, `www.ceraveindia.com`, `images.ctfassets.net` (Neutrogena/Contentful), `www.laroche-posay.co.in`, `theordinary.com`, `plumgoodness.com`, `www.dotandkey.com`, `www.paulaschoice.in`, `www.cosrx.com`, `onemg.gumlet.io`, `images-static.nykaa.com` (Bioderma), `www.reequil.com`.

---

## Internal Browser APIs and State

### lib/faceCheck

Client-side only, lazy-loaded. Both models are fetched at runtime from jsdelivr and googleapis.
- `checkFace(file): Promise<FaceCheckResult>`: MediaPipe `FaceDetector`; `{ ok: true }` for exactly one face, else `{ ok: false; reason: 'no_face' | 'multiple_faces' }`.
- `analyzeSkinFromFile(file): Promise<{ analysis: SkinAnalysis; landmarks }>` and `analyzeSkinFromLandmarks`, `detectFaceLandmarks`: FaceLandmarker plus pixel sampling.
- `SkinAnalysis`: `skin_type`, `skin_color`, `acne`, `pores`, `dark_spots`, `redness`, `swellness` each `{ present, severity, zones: string[] }`, `confidence`. Not the SPEC §8 shape.

### lib/resizeImage — `resizeImage(file: File, maxPx?: number): Promise<Blob>`

Client-side only. `createImageBitmap` + `OffscreenCanvas`, default `maxPx = 1024`, JPEG at 0.92; always JPEG output.

### lib/qualityMessages — constants

`PhotoQualityReason`, `QUALITY_MESSAGES`, `FaceCheckError`, `FACE_CHECK_MESSAGES`.

### sessionStorage contract

- `df_analysis`: the analysis JSON. Written at `app/upload/page.tsx:sendPhoto` only after the server responds and `clearConsent` is true. Read by the report page and the recommendations page without validation.
- `df_skin_analysis`: optional browser-side result. Written at `app/upload/page.tsx:sendPhoto`.
- `df_edits`: cleared on each new analysis.
- `df_consent`: the consent entry (`lib/consent.ts`); cleared only after a server response in the new flow.

## Error Format

SPEC.md §11 defines `{ "error": { "code": "...", "message": "..." } }`. `/api/recommend` implements it; `/api/analyze` implements it since PR #13 (not verified this run). The upload page delegates outcome to `decideAnalyzeOutcome`, which returns structured `{ action, message }` pairs, so the error panel now shows the appropriate button (`'retake'` → "Choose another photo", `'retry'` → "Try again").
