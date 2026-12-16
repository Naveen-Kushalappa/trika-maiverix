# Code Quality Assessment — trika-maiverix (Daily Face)

## Test Coverage

| Metric | Value (dde73a9) |
|---|---|
| Test framework | Node.js built-in `node:test` |
| Test files | 3 |
| Test cases | 18 (7 + 5 + 6) |
| Coverage tooling | None configured |
| Coverage % | Unknown (no instrumentation) |

**What is tested**:
- `lib/qualityMessages.ts`: all 5 `PhotoQualityReason` codes and both `FaceCheckError` codes produce non-empty strings (7 generated cases)
- `lib/resizeImage.ts`: `calcScale` for 5 boundary cases — no scale-up, landscape, portrait, exact fit, over-large input (5 cases)
- `lib/cameraCapture.ts`: `isCameraSupported` is false in Node; `stopStream(null)` does not throw; `stopStream` stops every track; `openCamera` requests the rear camera without audio and sets `srcObject`; `captureFrame` draws and returns the canvas Blob; `openCamera` propagates `NotAllowedError` (6 cases, with `navigator` and `OffscreenCanvas` mocked on `globalThis`)

**What is not tested**:
- `lib/faceCheck.ts` — requires browser globals (`URL`, `Image`, `HTMLImageElement`) not available in Node
- `lib/resizeImage.ts` `resizeImage` itself (only `calcScale`); `captureFrame`'s 640×480 fallback branch
- `app/upload/page.tsx` — full state machine (file selection, camera path, face check path, resize path, API call, error branches, navigation)
- `app/report/page.tsx` — sessionStorage read, rendering branches (referral flag, concerns, sensitivity)
- `app/api/analyze/route.ts` — route handler, multipart parsing, `?fail=quality` path
- No integration tests
- Photo quality edge cases (T3: dark, blurry, no-face, two-face) are manually tested per SPEC.md §13

**Assessment (lib/ and __tests__/, 3-point scale)**

| Criterion | Rating | Evidence |
|---|---|---|
| Naming clarity | good | Verb-first functions (`checkFace`, `openCamera`, `stopStream`), spec-literal type names |
| Function size | good | Every lib function is under 20 lines |
| Error handling | fair | Browser wrappers propagate platform errors to the page; `faceCheck` rejects with a generic `Image load failed`; `captureFrame` casts `getContext('2d')` without a null check |
| Test presence | fair | 3 of 4 lib modules tested; pure logic well covered, browser paths mocked |
| Duplication | good | None notable; `'image/jpeg'` at quality 0.92 appears in both `resizeImage` and `captureFrame` |
| Dead code | good | No unused exports or commented-out blocks seen |

## Linting

| Setting | Value |
|---|---|
| Tool | ESLint 10 |
| Config | eslint.config.mjs using `eslint-config-next/core-web-vitals` + `eslint-config-next/typescript` |
| Run | `npm run lint` |
| CI enforcement | None — no pipeline |

One `eslint-disable` comment present in `app/upload/page.tsx` line 106 (`@next/next/no-img-element`) — intentional, suppressing Next.js Image component suggestion for the preview `<img>` whose src is a local object URL that the Next.js Image component does not support. (Recorded at 33773e8; `app/upload/page.tsx` changed at dde73a9 and the line number was not re-checked.)

## Type Safety

- TypeScript strict mode enabled in `tsconfig.json`
- `noEmit: true` — TypeScript used for type checking only, not emit
- `allowImportingTsExtensions: true` — allows `import ... from '*.ts'` (used in test files)
- `isolatedModules: true` — compatible with Turbopack's per-file transform
- Path alias `@/*` → `./` consistent across imports
- Spec vocabularies are only partly typed: `PhotoQualityReason` and `FaceCheckError` exist; §8 `concerns[].type`, `skin_type`, `severity`, `zones` and `sensitivity_flags` have no shared union type (the report page uses `string` for concern type).

## Documentation Quality

| Artifact | Quality |
|---|---|
| README.md | Good — covers run commands, directory layout, feature build workflow, project rules, deploy notes |
| SPEC.md | Authoritative — user stories, acceptance criteria, data contract, recommendation rules, test plan, AIDLC log. Structural issues at dde73a9: two `## 16. Open decisions` sections, with stray AIDLC-log table rows between them; the first copy has the tech-stack item ticked, the second does not |
| SPEC.md §9 ingredient map | Explicitly unreviewed ("a starting point, not a reviewed reference"); rows merge concern keys; avoid column mixes ingredients, classes and product formats (see api-documentation.md) |
| PLAN.md | Detailed — task IDs, owners, dependencies, timeline, risks |
| tasks.csv | Machine-readable task list |
| Inline comments | Targeted — ponytail simplification markers, spec cross-references, TODOs; JSDoc in `lib/cameraCapture.ts` |

## CI/CD

No CI/CD pipeline found. No GitHub Actions workflows, no Dockerfile, no deployment scripts. Manual build check documented in README (`npm test && npm run lint && npm run build`).

## Technical Debt

| Debt Item | Severity | Location | Planned fix |
|---|---|---|---|
| Landing page is create-next-app boilerplate | Medium | app/page.tsx | Task C2 |
| /api/analyze is a stub | High | app/api/analyze/route.ts | Tasks A2, A3, A4 |
| /api/recommend not implemented | High | (absent) | Tasks B3, B4 |
| Concern → ingredient map not implemented | High | (absent: lib/ingredientMap.ts) | Task B2 |
| No consent gate (US-1) | High | (absent) | Task C1 |
| No zod contract validation; no shared §8 concern type | Medium | upload page, report page, API route | Task A1 |
| Ingredient map source is unreviewed and not 1:1 with §8 concerns | Medium | SPEC.md §9 | Owner verification (BA / HR / PM) |
| Duplicate `## 16. Open decisions` section and stray table rows | Low | SPEC.md (end of file) | No task |
| `.gitignore` begins with an unresolved merge-conflict marker line (`<<<<<<< HEAD`) | Low | .gitignore line 1 | No task |
| sessionStorage hand-off fragile on direct navigation | Low | app/report/page.tsx | No task; acknowledged in design |
| MediaPipe loads from external CDN with no fallback; WASM URL pinned to `@latest` | Medium | lib/faceCheck.ts | No task; acceptable for hackathon |
| No coverage instrumentation | Low | package.json | No task; manual T-test plan covers it |
| No CI/CD pipeline | Low | (absent) | Task E1 (deploy only, no CI) |
| Singleton MediaPipe detector in module scope | Low | lib/faceCheck.ts | Acceptable for browser; ponytail comment marks it |
