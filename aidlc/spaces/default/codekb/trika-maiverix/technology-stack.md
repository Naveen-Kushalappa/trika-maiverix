# Technology Stack — trika-maiverix (Daily Face)

## Languages

| Language | Version | Usage |
|---|---|---|
| TypeScript | ^5 | All source files; strict mode |
| CSS | (Tailwind v4) | Utility classes; dark mode via tokens and `dark:` variants |

## Runtime

| Runtime | Version | Usage |
|---|---|---|
| Node.js | not pinned; ≥22 needed for `--experimental-transform-types` in tests | Build, dev server, API route execution |
| Browser | Modern Chrome/Safari/Firefox (ES2017+ target) | Client components, camera, face detection, resize, `sessionStorage` |

## Frameworks and Libraries

| Name | Version | Purpose |
|---|---|---|
| Next.js | 16.5.1 | App Router, route handlers, `next/navigation`, `next/link`, `next/image`. Scripts call `node node_modules/next/dist/bin/next`; Turbopack |
| React / React DOM | 19.3.1 | UI |
| @mediapipe/tasks-vision | ^1.4.0 | `FaceDetector` and `FaceLandmarker`, lazy-loaded in `lib/faceCheck.ts` |
| tailwindcss + @tailwindcss/turbopack | 4.3.3 | Styling |
| typescript | ^5 | Type checking |
| eslint + eslint-config-next | ^10 / 16.5.1 | Linting (core-web-vitals + typescript presets) |
| @types/node, @types/react, @types/react-dom | ^20 / ^19 / ^19 | Types |

`package.json` (re-read at 4bf6751) lists exactly these: four runtime dependencies (`@mediapipe/tasks-vision`, `next`, `react`, `react-dom`) and the dev dependencies above.

Not in `package.json`: zod, UI kit, icon library, state library, DOM/React test tooling (jsdom, Testing Library), any image-analysis or metadata library, any LLM SDK. SPEC §8 suggests a schema library, SPEC §15 states a "zero new dependencies" posture; the team settled this with the hand-written validator in `lib/contract.ts`.

## LLM Providers

- Gemini (primary) and Groq (fallback) through plain `fetch`, no SDK; adapters in `lib/llm/gemini.ts` and `lib/llm/groq.ts`. Both routes use them.
- Defaults in `lib/llm/config.ts`: Gemini model `gemini-3.8-flash`, Groq model `qwen/qwen3.8-27b`, both overridable by `GEMINI_MODEL` and `GROQ_MODEL`.
- Both adapters accept one image. SPEC §16 says Groq's image support and data-retention terms are to be confirmed in the live check; the code does not show the result.
- Request settings: Gemini `thinkingLevel: 'low'` and `responseMimeType: 'application/json'` with optional `responseJsonSchema`; Groq `response_format: json_object`, `reasoning_effort: 'none'`.

| Setting | Analysis | Recommendation sentences |
|---|---|---|
| Temperature | 0 | 0.2 |
| Output tokens | 1500 | 600 by default (200 to 1200 accepted) |
| Deadline | 18 s (Gemini 12 s, Groq 6 s) | 4.5 s (Gemini 2.5 s, Groq 1.5 s) |
| Daily provider calls | 150 | 300 |
| Cache | none | 10 minutes, 100 entries |

`LLM_DISABLED=1` stops both. The vision model is also the only means of detecting a photo filter.

## Test Runtime and Scripts

`node:test` + `node:assert/strict`. `npm test` calls `node --experimental-transform-types --test '__tests__/**/*.test.ts'` directly; `scripts/run-tests.mjs` is a wrapper that adds that flag only when the Node version still accepts it (newer Node strips types by default) and takes file paths, but no npm script uses it. `npm run validate:catalogue` runs `scripts/validateCatalogue.ts`. `npm run lint` is `eslint`. package.json has no `"type": "module"`, so Node warns about reparsing `.ts` as ES modules. Tests import `../lib/*.ts` directly. Pure `lib/` logic is testable; page behaviour is not without new tooling. Server modules are tested with injected fakes (provider, clock, timer, log) or a fake `FetchLike`, so no key or network is needed.

## Styling

- Tailwind CSS 4.3.3 via `@import "tailwindcss"` in `app/globals.css`, with no config file; tokens in `@theme inline` (values in `component-inventory.md`, GlobalStyles). Dark mode follows `prefers-color-scheme`.
- Default Tailwind breakpoints (sm 640, md 768, lg 1024).
- Fonts: Plus Jakarta Sans (body) and Geist Mono through `next/font/google`.
- Rules: Tailwind classes only; no CSS modules, styled-components, other UI libraries or inline `style` (runtime-only values excepted); shared colours go in `app/globals.css`. Teal is the brand colour and amber is for warnings only, in README, the project rules and the code.

## Images

- `next/image` is used for local files (`/logo-navbar.png`, `/hero-face-sample.webp`) and for product photos in `app/_components/ProductImage.tsx`. The upload preview uses a plain `<img>` with an ESLint disable, because its source is an object URL.
- `next.config.ts` has `images.remotePatterns` for the 13 external product image hosts (PR #15). A new host must be added there before its images load.
- Photo upload format: the page accepts `image/jpeg,image/png` up to 10 MB, `resizeImage` always outputs JPEG with the longest edge at most 1024 px at quality 0.92, and the server accepts up to 4 MB.

## External Services (runtime)

| Service | URL | Purpose |
|---|---|---|
| MediaPipe WASM CDN | cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm | FilesetResolver WASM (unpinned `@latest`) |
| MediaPipe models | storage.googleapis.com/mediapipe-models/ | BlazeFace face detector and FaceLandmarker |
| Google Fonts | fonts.gstatic.com | Fonts via `next/font/google` |
| Gemini API | generativelanguage.googleapis.com | Server-side only: photo analysis and recommend sentences |
| Groq API | api.groq.com | Server-side only, fallback for both |
| Product image CDNs (13 hosts) | scdn.speedsize.com, www.cetaphil.in, www.ceraveindia.com, images.ctfassets.net, www.laroche-posay.co.in, theordinary.com, plumgoodness.com, www.dotandkey.com, www.paulaschoice.in, www.cosrx.com, onemg.gumlet.io, images-static.nykaa.com, www.reequil.com | Product photos, through `next/image` |

## Build Configuration

| Setting | Value |
|---|---|
| tsconfig target / moduleResolution / strict | ES2017 / bundler / true |
| Path alias | `@/*` → `./` |
| JSON imports | `resolveJsonModule` enabled; `app/api/recommend/route.ts` imports `@/data/catalogue.json` |
| Next.js `cacheComponents` | true (non-standard) |
| Next.js `partialPrefetching` | true (non-standard) |
| Turbopack rule | `*.css` through `@tailwindcss/turbopack` |
| `images.remotePatterns` | 13 `https` hosts |

Next 16 caveat: `README.md` and `AGENTS.md` direct readers to `node_modules/next/dist/docs/` before writing Next.js code. A new server component that reads cookies, headers or other request-derived state must follow those `cacheComponents` rules; `sessionStorage` is client-only. Route handlers read their body inside the handler.

## Data

Catalogue data is a static JSON file (`data/catalogue.json`); no database. Photos are never stored anywhere; the analyze route holds them in memory for one call.

## Environment and Secrets

- Provider keys and limits are read only in `lib/llm/config.ts` (pinned by `recommendSecurity.test.ts`). `.env.example` lists eight server-only names with empty values and one commented public display flag, `NEXT_PUBLIC_REPORT_SOURCE`. `.env.local` is gitignored; its contents were not opened.
- Server code uses Node's global `fetch`. The Next.js `server-only` package is not installed; the server-only boundary is a static test over import graphs.

## Deployment (planned)

SPEC §12 and PLAN task E1: Vercel or equivalent; not started in the repository. No Dockerfile or CI. AI provider keys go in `.env.local` (gitignored) and host environment variables, server-only. The daily caps and the recommend cache are per server instance, so they are best effort on serverless hosting. The 4 MB photo limit was set below Vercel's 4.5 MB body limit (`lib/analyzeUpload.ts:8`).
