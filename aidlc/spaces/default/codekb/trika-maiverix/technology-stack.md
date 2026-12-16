# Technology Stack — trika-maiverix (Daily Face)

## Languages

| Language | Version | Usage |
|---|---|---|
| TypeScript | ^5 | All source files; strict mode |
| CSS | (Tailwind v4) | Utility classes; dark mode via `dark:` variants |

## Runtime

| Runtime | Version | Usage |
|---|---|---|
| Node.js | not pinned; ≥22 needed for `--experimental-transform-types` in tests | Build, dev server, API route execution |
| Browser | Modern Chrome/Safari/Firefox (ES2017+ target) | Client components, camera, face detection, resize, `sessionStorage` |

## Frameworks and Libraries

| Name | Version | Purpose |
|---|---|---|
| Next.js | 16.5.1 | App Router, route handlers, `next/navigation`, `next/link`. Scripts call `node node_modules/next/dist/bin/next`; Turbopack |
| React / React DOM | 19.3.1 | UI |
| @mediapipe/tasks-vision | ^1.4.0 | `FaceDetector`, lazy-loaded in `lib/faceCheck.ts` (FaceLandmarker planned) |
| tailwindcss + @tailwindcss/turbopack | 4.3.3 | Styling |
| typescript | ^5 | Type checking |
| eslint + eslint-config-next | ^10 / 16.5.1 | Linting (core-web-vitals + typescript presets) |
| @types/node, @types/react, @types/react-dom | ^20 / ^19 / ^19 | Types |

Not present: zod, UI kit, state library, DOM/React test tooling (jsdom, Testing Library). SPEC §15 states a "zero new dependencies" posture.

## Test Runtime and Scripts

`npm test` calls `node --experimental-transform-types --test` directly; `scripts/run-tests.mjs` is a wrapper that adds that flag only when the Node version still accepts it (newer Node strips types by default) and takes file paths, but no npm script uses it. `npm run validate:catalogue` runs `scripts/validateCatalogue.ts`. package.json has no `"type": "module"`, so Node warns about reparsing `.ts` as ES modules.


`node:test` + `node:assert/strict`, run as `node --experimental-transform-types --test '__tests__/**/*.test.ts'`. Tests import `../lib/*.ts` directly. Pure `lib/` logic is testable; page behaviour (checkbox gating, redirects) is not without new tooling.

## External Services (runtime)

| Service | URL | Purpose |
|---|---|---|
| MediaPipe WASM CDN | cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm | FilesetResolver WASM (unpinned `@latest`) |
| MediaPipe model | storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/... | BlazeFace TFLite model |
| Google Fonts | fonts.gstatic.com | Geist fonts via `next/font/google` |

## Build Configuration

| Setting | Value |
|---|---|
| tsconfig target / moduleResolution / strict | ES2017 / bundler / true |
| Path alias | `@/*` → `./` |
| Next.js `cacheComponents` | true (non-standard) |
| Next.js `partialPrefetching` | true (non-standard) |

Next 16 caveat: `README.md` and `AGENTS.md` direct readers to `node_modules/next/dist/docs/` before writing Next.js code. A new server component that reads cookies, headers or other request-derived state must follow those `cacheComponents` rules; `sessionStorage` is client-only.

## Deployment (planned)

SPEC §12 and PLAN task E1: Vercel or equivalent; not started. No Dockerfile or CI. AI provider keys go in `.env.local` (gitignored), server-only.
