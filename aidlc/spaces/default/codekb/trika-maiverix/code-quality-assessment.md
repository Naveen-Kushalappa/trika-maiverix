# Code Quality Assessment — trika-maiverix (Daily Face)

## Test Coverage

| Metric | Value |
|---|---|
| Test framework | Node.js built-in `node:test` + `node:assert/strict` |
| Test files | 30 in flat `__tests__/` at c1e709a (was 21 at a80ea8f; nine new files added for PR #13 and related work) |
| Test command | `npm test` = `node --experimental-transform-types --test '__tests__/**/*.test.ts'` |
| Coverage tooling | None configured; coverage % unknown |

Files by area: llm and service (`llmProviders`, `llmConfigBudgetCache`, `readLimited`, `recommendInput`, `recommendWhy`, `recommendService`, `recommendClient`, `recommendSecurity`), matching and view (`recommend`, `recommendations`, `recommendationsPage`, `ingredientMap`, `explanationGuard`), browser helpers (`cameraCapture`, `consent`, `qualityMessages`, `resizeImage`), page and layout text (`layout`, `site`, `pages`). The nine new files at c1e709a were not read in detail this run.

**Tested**: pure `lib/` logic — ingredient map, selection rules, recommendations view logic (including `productImageSrc`), explanation guard, consent rules, quality/face-check message maps, `calcScale` boundaries, camera-capture helper, shared layout classes, site links and page text, the whole recommend service with fakes, both LLM adapters, config/budget/cache, `readLimited`, input cleaning, the browser client wrapper, and static security rules.

**Not tested**:
- `app/api/analyze/route.ts` and `app/api/recommend/route.ts` (routes are thin; the recommend logic is tested through the service)
- `app/upload/page.tsx` behaviour (only `layout.test.ts` reads its source for layout classes; no test covers the camera-switch path)
- `app/report/page.tsx` behaviour
- `lib/faceCheck.ts` (needs browser globals)
- `app/_components/ProductImage.tsx` — no DOM test tooling
- `app/recommendations/page.tsx` — only `recommendationsPage.test.ts` reads source for banned classes
- No DOM or React test tooling (no jsdom, no Testing Library); no integration tests. Adding it conflicts with "zero new dependencies" (SPEC §15).

### Camera capture test coverage (re-read this run)

`__tests__/cameraCapture.test.ts` has 6 tests:
1. `isCameraSupported()` returns false in Node.js — passes.
2. `stopStream(null)` does not throw — passes.
3. `stopStream` calls `stop()` on each track — passes.
4. `openCamera` calls `getUserMedia` with `facingMode: 'environment'` — **this test currently asserts the wrong behaviour**. When the fix is applied to change the facing mode default or accept a parameter, this test must be updated to match.
5. `captureFrame` draws the image and returns a Blob — passes.
6. `openCamera` rejects when `getUserMedia` throws `NotAllowedError` — passes.

The camera-switch fix requires updating test 4. If `openCamera` is changed to accept a `facingMode` parameter, test 4 should pass the new parameter and assert the correct resulting constraint. If the default is changed to `'user'`, test 4 should assert `facingMode === 'user'`.

### About Us text checks (verified at b1238a8)

`__tests__/pages.test.ts` is the only test that reads the About text. Known issues with the maker sentence. See `code-quality-assessment.md` for details.

**Note on `productImageSrc` test coverage**: `__tests__/recommendations.test.ts` tests the `productImageSrc` function. It likely asserts that absolute `https://` URLs return `null` (the current in-app-path guard). When the fix is applied to accept `https://` URLs, this test must be updated or it will fail.

### Test patterns a camera change must fit

| File | What it pins |
|---|---|
| `cameraCapture.test.ts` | `facingMode === 'environment'` in test 4 — must be updated when `openCamera` changes |
| `layout.test.ts` | Reads `app/upload/page.tsx` source for layout classes; a new button in the viewfinder is not checked by any existing test |
| `recommendSecurity.test.ts` | Static lists; `lib/cameraCapture.ts` is a browser-only module and not in the server-only list |

Conventions in new tests: plain `test()` calls, relative `.ts` imports, `globalThis` mocks restored in `finally`, vocabularies looped `as const`.

## Linting and Types

- ESLint 10 flat config (`eslint.config.mjs`, Next core-web-vitals + typescript, ignores `.next/`, `out/`, `build/`, `.claude/**`, `aidlc/**`); `npm run lint`; no CI enforcement. No Prettier yet (team plans it).
- Inline disables: `react-hooks/set-state-in-effect` (consent guard, upload, report, recommendations), `@next/next/no-img-element` (preview `<img>` with object URL).
- TypeScript strict, `noEmit`, `isolatedModules`, `allowImportingTsExtensions`, `@/*` alias.

## Documentation Quality

- `README.md`: good (run steps, structure table, AI-DLC workflow) but "Where things live" is stale, and line 58 still says the standard colour is black.
- `SPEC.md`: thorough; §8 omits `summary` that §11 returns.
- `PLAN.md`, `tasks.csv`: detailed task IDs and dependencies.

## CI/CD

None (no `.github/`, no pipeline files, no Dockerfile). Manual check per README: `npm test && npm run lint && npm run build`. Deployment (E1) not started.

## Catalogue and Matching Data Quality

- **26 of 63 products now have `image_url`** — all absolute `https://` URLs pointing to brand or CDN hosts.
- Some `image_url` values in the catalogue have malformed double query strings (`?rev=-1?w=500&...`).
- Prices are approximate.
- Premium tier has one product per step.
- New optional fields (`time_of_day`, `step_order`) added to some products.

## Quality of the Camera Capture Area (camera-switch-fix scan, 2026-12-17)

Ratings on the quick scale (good / fair / poor):

| Aspect | Rating | Evidence |
|---|---|---|
| Naming clarity | good | `openCamera`, `captureFrame`, `stopStream`, `isCameraSupported` are self-documenting |
| Function size | good | All four functions are small and single-purpose |
| Error handling | good | `openCamera` is a simple promise; callers (upload page) handle `NotAllowedError` distinctly |
| Test presence | good for the module overall, but test 4 asserts the wrong (buggy) behaviour | Six tests in `__tests__/cameraCapture.test.ts`; test 4 must be updated with the fix |
| Duplication | good | Single `openCamera` function; no duplication |
| Dead code | none | All four exports are used |
| Camera-switch gap | poor | No `facingMode` parameter, no flip-camera state in the page, no camera-switch button in the viewfinder JSX |

## Quality of the Upload Page (camera-switch-fix scan, 2026-12-17)

Ratings on the quick scale (good / fair / poor):

| Aspect | Rating | Evidence |
|---|---|---|
| Naming clarity | good | `handleOpenCamera`, `handleCapturePhoto`, `handleCancelCamera`, `handleRetry`, `handleChooseAnother` are clear |
| State management | good | `Status` and `ErrorKind` unions; refs for resized blob and skin analysis cover the retry path cleanly |
| Error handling | good | `decideAnalyzeOutcome` centralises outcome logic; `NotAllowedError` handled distinctly from generic camera failures |
| Camera-switch gap | poor | Viewfinder JSX offers only "Take Photo" and "Cancel"; no flip button, no `facingMode` state |
| Test presence | poor | No behavioural tests; only `layout.test.ts` reads the source for layout class checks |
| Consent lifecycle | good (improved from prior scan) | Consent is now cleared only after the server responds, so `handleRetry` can resend without redirecting to `/consent` |

## Technical Debt

| Debt Item | Severity | Location | Planned fix |
|---|---|---|---|
| `openCamera` hard-codes `facingMode: 'environment'`; no camera flip UI | High (this intent) | `lib/cameraCapture.ts:21`; `app/upload/page.tsx` viewfinder JSX | This intent (camera-switch-fix) |
| `productImageSrc` rejects all `https://` URLs; product images never show | High | `lib/recommendations.ts` | Active intent (product-image-fix) |
| `next.config.ts` missing `images.remotePatterns` for 13 external hosts | High | `next.config.ts` | Active intent (product-image-fix) |
| Dermatologist banner on the report ignores `severe` concerns (SPEC US-5 AC4, project safety rule) | High | `app/report/page.tsx:84` | None yet |
| No shared analysis type or contract validator; four local versions | Medium | report page, `lib/recommendations.ts`, `lib/recommend.ts`, `lib/recommendInput.ts` | Task A1 |
| `JSON.parse` of stored analysis without a guard | Medium | report and recommendations pages | None |
| Privacy page covers only the photo, is not called a "Privacy Policy" | Medium | `lib/pages.ts:131-140`, `lib/consent.ts:18-26` | Team decision |
| `cameraCapture.test.ts` test 4 asserts the buggy `facingMode: 'environment'` — will fail correctly when the fix is applied | Low (expected test failure on fix) | `__tests__/cameraCapture.test.ts:71-76` | Update the test as part of the camera-switch fix |
| Some `image_url` values in catalogue have malformed double query strings | Medium | `data/catalogue.json` (c006, c007, m009, m008) | Should be fixed before demo |
| Ingredient map and concern tables unreviewed by BA/HR/PM | Medium | `lib/ingredientMap.ts` | Owner review before shipping |
| Written brand rule (black) contradicts the code (teal) | Medium | `README.md:58` | Team to confirm and correct |
| MediaPipe from CDN, unpinned `@latest`, no fallback | Medium | `lib/faceCheck.ts` | None |
| In-memory daily cap and cache are per server instance (best effort on serverless) | Low | `lib/llm/budget.ts`, `cache.ts` | Accepted |
| No coverage instrumentation; no CI | Low | `package.json` | E1 (deploy only) |
| Singleton MediaPipe detector in module scope | Low | `lib/faceCheck.ts` | Accepted (ponytail) |
| Hex colours and a static inline `style` in FaceScanIllustration | Low | `app/_components/FaceScanIllustration.tsx` | None |
