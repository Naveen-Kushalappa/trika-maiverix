## Developer Code Scan Results

Intent 261217-real-analyze-endpoint (PLAN A3 + A4 + A5). Focused scan, Minimal depth, commit a80ea8f. Read-only: no test, build or program was run. `.env.local` was never opened.

### Scan Coverage
- **Analyzed deeply**:
  - `app/api/analyze/route.ts`, `app/api/recommend/route.ts`
  - `app/upload/page.tsx`
  - `app/report/page.tsx`
  - `lib/faceCheck.ts` (exports, types, `checkFace`, `analyzeSkinFromFile`; landmark internals only skimmed)
  - `lib/qualityMessages.ts`, `lib/resizeImage.ts`, `lib/readLimited.ts`
  - `lib/llm/` (types, config, budget, gemini, groq; cache header)
  - `lib/recommendService.ts`, `lib/recommendInput.ts`
  - `package.json`
  - `__tests__/recommendSecurity.test.ts`, `__tests__/qualityMessages.test.ts`
- **Skimmed only**: `lib/recommendWhy.ts` (first 60 lines), `lib/recommendClient.ts`, `lib/consent.ts` (header), `app/recommendations/page.tsx` (imports and the `df_analysis` read), `lib/catalogue.ts`, `lib/recommend.ts`, `lib/ingredientMap.ts`, `lib/explanationGuard.ts`, `data/`, `public/hero-face-sample.webp`, the other 19 files in `__tests__/` (test names only, plus `pages.test.ts` header and source-text patterns), `.env.example` (names only).
- **Left out**: `node_modules/`, `.next/`, `.claude/`, `aidlc/`, `.env.local`.

Also read as evidence (outside the snapshot paths, not claimed as analyzed): SPEC.md §5-8, §11-13, §16 and the US-3/US-4/US-5 text; PLAN.md rows A1, A3-A5, I1.

### Packages Found
- `dailyface` — single Next.js 16.5.1 app — TypeScript — one deployable; `app/api/*` are route handlers.

### Build System
- **Type**: npm scripts over Next.js (Turbopack) and `node --test`.
- **Config Files**: `package.json`, `tsconfig.json`, `next.config.ts` (`cacheComponents: true`), `eslint.config.mjs`.
- **Build Dependencies**: none beyond `next`, `react`, `@mediapipe/tasks-vision`; `lib/` modules import siblings with `.ts` extensions so `node:test` can load them.

### APIs Discovered
- `POST /api/analyze` — `app/api/analyze/route.ts` — 1 endpoint, STUB (see findings 1.x).
- `POST /api/recommend` — `app/api/recommend/route.ts` (B4, merged) — 1 endpoint; thin wrapper over `lib/recommendService.ts`.

### Frameworks & Libraries
- Next.js 16.5.1, React 19.3.1, `@mediapipe/tasks-vision` ^1.4.0, Tailwind 4.3.3, TypeScript ^5.
- zod: NOT a dependency. `node_modules/zod` 4.6.7 exists only as a dev-only transitive package (`package-lock.json:6667-6671`, `"dev": true`, a dependency of `eslint-plugin-react-hooks`, lock line 3548). Importing it would need `npm install zod` and a `package.json` change, against SPEC §15 "zero new dependencies".
- No LLM SDK; both adapters use plain `fetch`.

### Test Coverage
- **Test Directories**: `__tests__/` (21 files, flat).
- **Test Frameworks**: `node:test` + `node:assert/strict`; `npm test` = `node --experimental-transform-types --test '__tests__/**/*.test.ts'`.
- **Coverage Config**: absent.
- Nothing tests `app/api/analyze/route.ts`, `app/upload/page.tsx`, `app/report/page.tsx` or `lib/faceCheck.ts`.

### Code Quality Indicators
- **Linting**: ESLint 10 flat config.
- **CI/CD**: none (`.github/` absent).
- **Documentation**: README, SPEC, PLAN; `lib/` headers cite FR/NFR ids.

### Technical Debt Signals
- `.gitignore:1` contains a stray merge-conflict marker line `<<<<<<< HEAD` (no `=======` or `>>>>>>>` partner found).
- `app/upload/page.tsx:181` logs the landmarker result to the browser console.
- `app/upload/page.tsx:206-219` writes `df_analysis` before the `usable` check.

## Findings by question

### 1. Stub route and upload page (A3, A5 gap)
- **Stub**: `app/api/analyze/route.ts:28-34` ignores the body, returns `HAPPY_ANALYSIS` after an 800 ms sleep, or `QUALITY_FAIL` (`reason: 'too_dark'`) for `?fail=quality` (`:30-31`). It emits `summary` (string or null) that SPEC §8's JSON omits but §11 requires. Signature `POST(req: NextRequest)`, `Response.json`, no try/catch, no error envelope, no consent check, no test.
- **Request** (`app/upload/page.tsx:199-203`): `FormData` with one field `front` = the resized JPEG blob, file name `front.jpg`; `fetch('/api/analyze', { method:'POST', body: form })`. No `left`/`right`. No timeout or abort on the client fetch (SPEC US-4 AC3 wants < 20 s).
- **Order in `handleSubmit`** (`:153-225`): `requireConsent()` -> `checkFace(file)` (`:161-172`; fail shows `FACE_CHECK_MESSAGES[reason]`, a throw shows "Could not check the photo") -> `analyzeSkinFromFile(file)` (`:178-185`, non-fatal; result kept in `skinAnalysis`) -> `resizeImage(file)` (`:190`) -> upload.
- **Consent clearing**: `clearConsent(sessionStorage)` at `:202`, immediately before `fetch`. Consequence for A5: after ANY upload failure, "Try again" (`:353`) returns to `preview` and the next `handleSubmit` calls `requireConsent()` (`:155`), which finds no consent and `router.replace('/consent')` (`:59`). So a retry after an API error forces the user back through consent. Retake choices (`openFileChooser`, camera) also call `requireConsent()` (`:64`, `:111`, `:91`).
- **Response handling** (`:204-224`): `!res.ok` -> `throw` -> generic catch "Something went wrong. Check your connection and try again." (`:222`). The error body is never read, so `{error:{code,message}}` is ignored. On ok: `res.json()` is stored as `df_analysis` unvalidated (`:206`), `df_skin_analysis` stored only if `skinAnalysis` exists (`:207-209`). Then `if (!data.photo_quality?.usable)` (`:210`) maps `reason` through `QUALITY_MESSAGES` (`:211-216`), falls back to "Your photo could not be used. Please try again with a clearer photo.", sets `status='error'` and returns; otherwise `router.push('/report')`.
- **A5 gap**: the `usable=false` branch already exists but (a) `df_analysis` is persisted with `skin_type: null` BEFORE the check (so `/report` and `/recommendations` open directly would render or post a failed analysis; `app/report/page.tsx:93` prints `skin_type`), (b) the "retake" is the generic inline alert with "Try again" which keeps the same photo in `preview` (`:353`) instead of clearing it, and offers no retake guidance link, (c) every non-2xx, network and parse failure shares one message, (d) the retry-after-error consent redirect above, (e) no client timeout.
- **Status union** `'idle'|'preview'|'submitting'|'error'|'camera'` (`:18`); inline error panel `role="alert"` `:345-359`; submit button `data-testid="btn-submit"`.

### 2. `lib/faceCheck.ts` and `df_skin_analysis`
- Browser-only, lazy-imported. `checkFace` (`:64`) uses MediaPipe FaceDetector (zero -> `no_face`, >1 -> `multiple_faces`). `analyzeSkinFromFile` (`:484`) runs a FaceLandmarker (`getLandmarker` `:28`) and pixel sampling.
- `SkinAnalysis` (`:74-83`): `skin_type`, `skin_color` (string), and `acne`, `pores`, `dark_spots`, `redness`, `swellness` each `{present, severity, zones: string[]}`, `confidence`. It differs from SPEC §8: no `photo_quality`, no `concerns[]` array, no `sensitivity_flags`, no `referral_flag`, no `summary`; keys `pores` and `swellness` are not SPEC concern types (`enlarged_pores`, no swelling); `zones` is untyped `string[]`.
- Consumer: only `app/report/page.tsx` (local copy of the type `:22-31`, read from `df_skin_analysis` `:55-60`, rendered `:96-160`). `/recommendations` does not read it.
- **Report page uses**: `confidence` (`:80`), `referral_flag` banner (`:84`; does NOT check `severe` concerns, US-5 AC4 gap), `summary` (`:163-168`, only when non-null), `sensitivity_flags` (`:191`, hides when first is `'none'`), `concerns` with severity colour and zones. It does not read `photo_quality`. Local `Analysis` type (`:9-16`) has `skin_type: string`. Disclaimer present (`:205-207`).

### 3. Photo-quality messages and retake UI
- `lib/qualityMessages.ts`: `PhotoQualityReason` = the five SPEC §8 non-null reasons (`:2-7`); `QUALITY_MESSAGES: Record<PhotoQualityReason,string>` (`:11-17`); `FaceCheckError` and `FACE_CHECK_MESSAGES` for the client-side checks (`:9`, `:19-22`). Isomorphic, no imports. `__tests__/qualityMessages.test.ts` loops the five reasons and two face errors for non-empty strings.
- Retake UI today = the generic error panel in the upload page (see 1). There is no separate retake component or guidance link; `/upload/guide` exists as a static page.

### 4. Provider layer reuse (B4) and what is missing
- **Reusable as is**: `readLlmConfig(env)` (`lib/llm/config.ts:33`; the only module allowed to touch `process.env` and key names, enforced by `__tests__/recommendSecurity.test.ts:108-117`): keys, model names, `maxOutputTokens` (default 600, range 200-1200), `dailyCallCap` (300), kill switch `LLM_DISABLED==='1'`. `createBudget` (`lib/llm/budget.ts:25`): `isDisabled()`, `tryTake()`, UTC-day in-memory counter. Fixed error kinds `PROVIDER_ERROR_KINDS` (`lib/llm/types.ts:6-13`): `no_key|timeout|http_error|bad_json|truncated|refused`. `LlmProvider.generateJson`, `FetchLike`, never-throw adapters, key only in a header (`gemini.ts:80` `x-goog-api-key`; `groq.ts:71` `Authorization`).
- **Patterns to copy from `lib/recommendService.ts`**: deps injection (`:61-72`), `callProvider` with its own `AbortController` and injected timer (`:111-136`), providers in order skipping disabled ones, `budget.tryTake()` immediately before each real call (`:198`), closed-union log lines with no user data (`:41-59`), fixed error table and `errorResult` (`:89-100`), `handleX` try/catch -> fixed `internal_error` (`:228-245`), `createRecommendDeps` default wiring held once per process (`app/api/recommend/route.ts:10`).
- **Not reusable / must change**:
  - Text only: `ProviderRequest` has `system`, `user: string` (`types.ts:18-27`); no image field. Gemini builds `contents:[{role:'user',parts:[{text}]}]` (`gemini.ts:65`); an image needs an `inlineData{mimeType,data}` part. Groq builds `messages` with string `content` (`groq.ts:56-59`); an image needs OpenAI-style `image_url` data-URL content parts. Whether the default Groq model `qwen/qwen3.8-27b` (`config.ts:19`) accepts images is unverified (SPEC §16 open decision #2: vision provider and its retention terms are undecided).
  - Temperature is hard-coded 0.2 in both adapters (`gemini.ts:70`, `groq.ts:60`); SPEC §8 wants 0 (or lowest). `ProviderRequest` has no temperature field.
  - Gemini sets `thinkingConfig` and Groq `reasoning_effort` (`gemini.ts:72`, `groq.ts:63-64`), model-specific.
  - Deadlines are recommend-specific: `DEADLINE_MS = 4500`, `PROVIDER_LIMITS` gemini 2500 ms / groq 1500 ms with 500 ms min-left (`recommendService.ts:31-37`). A vision call needs up to the SPEC 20 s analysis limit and one retry.
  - `maxOutputTokens` default 600 is shared; the analysis JSON plus a 2-4 sentence summary should fit but is unverified.
  - `lib/llm/cache.ts` and `recommendWhy.ts` are recommend-specific (cache keyed on analysis text; never cache photos).
  - `readLimited` returns decoded text (`:63`) and its default limit is 32 KB (`:7`); a photo needs a binary reader or `request.formData()` with a separate size check.
  - Log lines (`LogSource`, `SummaryOutcome`) are closed unions for recommend; analyze would need its own.
- **Contract/zod**: no `lib/contract.ts`, no `mocks/` directory (PLAN A1 not merged; A3 depends on A1). `lib/recommendInput.ts` has a hand-written cleaner for part of the contract: `ZONE_CODES` (`:15-23`, exact SPEC zone list), `CleanSensitivityFlag`, `SEVERITIES`, concern/skin-type vocabularies from `lib/catalogue.ts` (`SKIN_TYPES`, `CONCERN_TYPES`); it DROPS unknown values rather than rejecting, so it is not a strict validator. `PhotoQualityReason` lives in `qualityMessages.ts`. `confidence` and `referral_flag` are not typed in any shared module.
- Static security tests that new modules must respect: `recommendSecurity.test.ts` lists `NEW_MODULES` (static list; new analyze modules are not covered unless added), `isServerOnly` (`lib/llm/`, `app/api/`, listed lib files; a client component must not import them), `NEXT_PUBLIC_*KEY|SECRET|TOKEN` ban, and "imports only relative files and `node:crypto`" for listed modules (so a `zod` import in a listed module would fail that rule).

### 5. Image size handling
- `resizeImage(file, maxPx=1024)` (`lib/resizeImage.ts:6-14`): longest edge 1024 px (`calcScale` never upscales), `OffscreenCanvas`, JPEG quality 0.92. Output is JPEG regardless of input (PNG converted).
- Page limit: `MAX_BYTES = 10 MB` (`app/upload/page.tsx:16`, checked in `handleFile` `:92`); `accept="image/jpeg,image/png"` (`:338`).
- Server: no limit exists for `/api/analyze`. `readLimited` is 32 KB by default and text-only (see 4). A 1024 px JPEG is typically a few hundred KB; no measured figure.

### 6. Existing tests
- 21 files. Touching this area: `qualityMessages.test.ts` (messages exist), `resizeImage.test.ts` (5 `calcScale` cases), `consent.test.ts`, `recommendSecurity.test.ts` (static source checks, see 4), `layout.test.ts` (lists `app/upload/page.tsx` and `app/report/page.tsx` at lines 65-66, 92 for layout-class source checks), `readLimited.test.ts`, `llmProviders.test.ts` (fake `FetchLike`, asserts the exact request body of both adapters, so adding fields to the request shape needs test updates), `llmConfigBudgetCache.test.ts`, `recommendService.test.ts` (injected fakes: providers, clock, timer, log; `__tests__/recommendFakes.ts`), `recommendInput/Why/Client/recommend/recommendations/recommendationsPage.test.ts`.
- No test for the analyze route, upload page, report page or `faceCheck`.
- `pages.test.ts` pattern: reads route source text with `readFileSync(new URL('../app/<name>/page.tsx', import.meta.url))` and asserts with `assert.match` on `export const metadata`, `<ContentPage`, `'use client'` absence, `<Link href="/consent"`; it covers only the five content pages. Same source-text style is the only way pages are tested.
- Conventions: plain `test()`, relative `.ts` imports, fakes injected through `deps`, `globalThis` mocks restored in `finally`.

### 7. SPEC rules that apply
- **§8 contract** (do not change): `photo_quality{usable:boolean, reason}`, `skin_type`, `concerns[{type,severity,zones}]`, `sensitivity_flags`, `referral_flag`, `confidence`; §11 adds `summary` (string). Vocabularies: `skin_type` oily|dry|combination|normal; `concerns[].type` acne|dark_spots|pigmentation|enlarged_pores|dryness|oiliness|fine_lines|redness|dark_circles; `severity` mild|moderate|severe; `zones` forehead|nose|left_cheek|right_cheek|chin|under_eyes|t_zone; `sensitivity_flags` redness|irritation|none; `confidence` low|medium|high; `photo_quality.reason` null|too_dark|blurry|face_not_visible|multiple_faces|filter_detected. Prompting rules: JSON only, validate with a schema library (zod/Pydantic), temperature 0 or lowest, report only clearly visible signs, `referral_flag: true` for anything unusual (lesions, rashes, infection).
- **§11**: `POST /api/analyze`, multipart `front` required, `left`/`right` optional; response §8 JSON + `summary`; errors `{ "error": { "code", "message" } }`.
- **US-3**: AC1 no face / >1 face -> retake message (client side, exists); AC2 `usable=false` -> show returned reason and retake guidance.
- **US-4**: AC1 output always validates, invalid output retried once, then a friendly error; AC2 only the fixed categories; AC3 under 20 s for a front photo.
- **US-5**: AC1 type/severity/zones; AC3 2-4 sentence summary written by the LLM from the structured result only; AC4 banner on any `severe` concern or `referral_flag` (the report checks only `referral_flag`); AC5 disclaimer always visible.
- **Open**: SPEC §16 "Which vision AI provider/model, and confirm its data-retention terms" is unchecked. PLAN A3 (`PLAN.md:46`) depends on A1 and A2; A4 (`:47`) is "in same endpoint"; A5 (`:48`) is "Manual T3 cases behave". T1 wants identical `skin_type` across 3 runs (temperature 0). I1 swaps mocks for real APIs.
- Whether summary is a second model call or the same call is not fixed by SPEC; PLAN says "in same endpoint".

### 8. Privacy rules found
- SPEC §12: photos never written to disk or a database; no third-party analytics on the upload page; consent before upload; check the provider's retention terms; keys only in server env vars.
- Project rules (project.md Forbidden/Mandated): never persist photos, no analytics on the upload page, no provider keys in client components or the bundle, keys in `.env.local` / host env read only in server code, `npm test && npm run lint && npm run build` before a PR, never change the §8 contract, never exceed the story's acceptance criteria.
- Code state: no `fs`/DB use for photos anywhere in `app/` or `lib/`; the upload page holds the photo in memory and an object URL (revoked `:69-73`); no analytics code found (grep for `gtag|analytics|sendBeacon` hits nothing); `.env.example` lists the seven server-only names, none `NEXT_PUBLIC_`. Consent text promises "not stored... used for this one analysis and then discarded" and "never used to train AI models" (`lib/consent.ts` notice), which depends on the chosen provider's terms (open decision). The recommend log lines carry no user data by type; an analyze log must follow the same closed-union rule and must never log the image or raw model text.

## Handoff Summary
- **Intent-relevant finding**: `/api/analyze` is a pure stub (`app/api/analyze/route.ts:28-34`) and the provider layer is text-only with recommend-specific deadlines (`lib/recommendService.ts:31-37`), a hard-coded 0.2 temperature (`gemini.ts:70`, `groq.ts:60`) and no image field (`lib/llm/types.ts:18-27`); there is no `lib/contract.ts`, no `mocks/` and no zod dependency (zod 4.6.7 is only a dev-only transitive package). On the client, `clearConsent` runs before the fetch (`app/upload/page.tsx:202`), so retry after any API error redirects to `/consent`, and `df_analysis` is saved before the `usable` check (`:206` vs `:210`).
- **Risks / follow-up**:
  - Vision provider and its retention terms are an open decision (SPEC §16); the Groq default model may not take images.
  - `.gitignore:1` has a stray `<<<<<<< HEAD`.
  - Report page ignores `severe` for the dermatologist banner (`app/report/page.tsx:84`); outside this intent's task list but US-5 AC4.
  - `__tests__/llmProviders.test.ts` pins the exact adapter request bodies; `recommendSecurity.test.ts` uses static module lists, so new server modules need adding to it to stay covered.
  - `readLimited` is text-only with a 32 KB default; do not reuse it for the photo as is.
  - `lib/faceCheck.ts` `SkinAnalysis` is a different shape from §8 and must not be mixed with `df_analysis`.
