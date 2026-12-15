# Code Quality Assessment — trika-maiverix (Daily Face)

## Test Coverage

| Metric | Value |
|---|---|
| Test framework | Node.js built-in `node:test` |
| Test files | 2 |
| Total assertions | 12 |
| Coverage tooling | None configured |
| Coverage % | Unknown (no instrumentation) |

**What is tested**:
- `lib/qualityMessages.ts`: all 5 `PhotoQualityReason` codes and both `FaceCheckError` codes produce non-empty strings (7 assertions)
- `lib/resizeImage.ts`: `calcScale` for 5 boundary cases — no scale-up, landscape, portrait, exact fit, over-large input (5 assertions)

**What is not tested**:
- `lib/faceCheck.ts` — requires browser globals (`URL`, `Image`, `HTMLImageElement`) not available in Node
- `app/upload/page.tsx` — full state machine (file selection, face check path, resize path, API call, error branches, navigation)
- `app/report/page.tsx` — sessionStorage read, rendering branches (referral flag, concerns, sensitivity)
- `app/api/analyze/route.ts` — route handler, multipart parsing, `?fail=quality` path
- No integration tests
- Photo quality edge cases (T3: dark, blurry, no-face, two-face) are manually tested per SPEC.md §13

## Linting

| Setting | Value |
|---|---|
| Tool | ESLint 10 |
| Config | eslint.config.mjs using `eslint-config-next/core-web-vitals` + `eslint-config-next/typescript` |
| Run | `npm run lint` |
| CI enforcement | None — no pipeline |

One `eslint-disable` comment present in `app/upload/page.tsx` line 106 (`@next/next/no-img-element`) — intentional, suppressing Next.js Image component suggestion for the preview `<img>` whose src is a local object URL that the Next.js Image component does not support.

## Type Safety

- TypeScript strict mode enabled in `tsconfig.json`
- `noEmit: true` — TypeScript used for type checking only, not emit
- `allowImportingTsExtensions: true` — allows `import ... from '*.ts'` (used in test files)
- `isolatedModules: true` — compatible with Turbopack's per-file transform
- Path alias `@/*` → `./` consistent across imports

## Documentation Quality

| Artifact | Quality |
|---|---|
| README.md | Good — covers run commands, directory layout, feature build workflow, project rules, deploy notes |
| SPEC.md | Authoritative — user stories, acceptance criteria, data contract, recommendation rules, test plan, AIDLC log |
| PLAN.md | Detailed — task IDs, owners, dependencies, timeline, risks |
| tasks.csv | Machine-readable task list |
| Inline comments | Targeted — ponytail simplification markers, spec cross-references, TODOs |

## CI/CD

No CI/CD pipeline found. No GitHub Actions workflows, no Dockerfile, no deployment scripts. Manual build check documented in README (`npm test && npm run lint && npm run build`).

## Technical Debt

| Debt Item | Severity | Location | Planned fix |
|---|---|---|---|
| Landing page is create-next-app boilerplate | Medium | app/page.tsx | Task C2 |
| /api/analyze is a stub | High | app/api/analyze/route.ts | Tasks A2, A3, A4 |
| /api/recommend not implemented | High | (absent) | Tasks B3, B4 |
| No consent gate (US-1) | High | (absent) | Task C1 |
| No zod contract validation | Medium | upload page, API route | Task A1 |
| sessionStorage hand-off fragile on direct navigation | Low | app/report/page.tsx | No task; acknowledged in design |
| MediaPipe loads from external CDN with no fallback | Medium | lib/faceCheck.ts | No task; acceptable for hackathon |
| No coverage instrumentation | Low | package.json | No task; manual T-test plan covers it |
| No CI/CD pipeline | Low | (absent) | Task E1 (deploy only, no CI) |
| Singleton MediaPipe detector in module scope | Low | lib/faceCheck.ts | Acceptable for browser; ponytail comment marks it |
