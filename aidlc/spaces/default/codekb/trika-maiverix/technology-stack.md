# Technology Stack — trika-maiverix (Daily Face)

## Languages

| Language | Version | Usage |
|---|---|---|
| TypeScript | ^5 | All source files; strict mode enabled |
| CSS | (Tailwind v4) | Styling via utility classes |

## Runtime

| Runtime | Version | Usage |
|---|---|---|
| Node.js | (not pinned; ≥22 required for `--experimental-transform-types` in test) | Build, dev server, API route execution |
| Browser | Modern Chrome/Safari/Firefox (ES2017+ target) | Client components, face detection, image resize |

## Frameworks

| Framework | Version | Purpose |
|---|---|---|
| Next.js | 16.5.1 | App Router, server/client components, API routes, Image optimization |
| React | 19.3.1 | UI rendering |
| React DOM | 19.3.1 | DOM rendering |

## Libraries (production)

| Library | Version | Purpose |
|---|---|---|
| @mediapipe/tasks-vision | ^1.4.0 | Client-side face detection (FaceDetector); FaceLandmarker planned for zone overlay |

## Libraries (development / build)

| Library | Version | Purpose |
|---|---|---|
| tailwindcss | 4.3.3 | Utility-first CSS |
| @tailwindcss/turbopack | 4.3.3 | Tailwind integration with Next.js Turbopack dev bundler |
| typescript | ^5 | Type checking |
| eslint | ^10 | Linting |
| eslint-config-next | 16.5.1 | Next.js-specific ESLint rules (core-web-vitals + typescript presets) |
| @types/node | ^20 | Node.js type definitions |
| @types/react | ^19 | React type definitions |
| @types/react-dom | ^19 | React DOM type definitions |

## Test Runtime

| Tool | Version | Purpose |
|---|---|---|
| node:test | built-in (Node ≥22) | Test runner; zero additional dependencies |
| node:assert/strict | built-in | Assertions |

## External Services (runtime)

| Service | URL | Purpose |
|---|---|---|
| MediaPipe WASM CDN | cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm | FilesetResolver WASM binary |
| MediaPipe model | storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/... | BlazeFace Short Range TFLite model |
| Google Fonts | fonts.gstatic.com | Geist and Geist Mono fonts via next/font/google |

## Build Configuration

| Setting | Value |
|---|---|
| tsconfig target | ES2017 |
| tsconfig moduleResolution | bundler |
| tsconfig strict | true |
| Path alias | `@/*` → `./` (workspace root) |
| Next.js cacheComponents | true |
| Next.js partialPrefetching | true |
| Turbopack CSS loader | @tailwindcss/turbopack |

## Deployment (planned)

SPEC.md §12 and PLAN.md task E1 reference Vercel or equivalent public URL. No Dockerfile or CI/CD pipeline exists yet. Environment variables (AI provider keys) go in `.env.local` (gitignored), server-only.
