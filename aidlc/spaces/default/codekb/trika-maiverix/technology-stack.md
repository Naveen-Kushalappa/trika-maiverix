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

`package.json` (re-read this run) lists exactly these: four runtime dependencies (`@mediapipe/tasks-vision`, `next`, `react`, `react-dom`) and the dev dependencies above.

Not in `package.json`: zod, UI kit, icon library, state library, DOM/React test tooling (jsdom, Testing Library), any LLM SDK. `node_modules/zod` 4.6.7 exists only as a dev-only transitive dependency of `eslint-plugin-react-hooks` (`package-lock.json:3548`, `:6667-6671`); it is not a project dependency, so importing it would need `npm install zod`. SPEC §15 states a "zero new dependencies" posture; SPEC §8 asks for validation "with a schema library (e.g. zod / Pydantic)", so the two statements conflict for PLAN A1/A3 and the team has to decide.

## LLM Providers (B4, delivered)

- Gemini (primary) and Groq (fallback) through plain `fetch`, no SDK; adapters in `lib/llm/gemini.ts` and `lib/llm/groq.ts`.
- Defaults in `lib/llm/config.ts`: Gemini model `gemini-3.8-flash`, Groq model `qwen/qwen3.8-27b`, both overridable by `GEMINI_MODEL` and `GROQ_MODEL`. Whether either default accepts image input is not established by the code; both adapters send text only.
- Request settings fixed in the adapters: temperature 0.2; Gemini `thinkingLevel: 'low'` and `responseMimeType: 'application/json'` with optional `responseJsonSchema`; Groq `response_format: json_object`, `reasoning_effort: 'none'`.
- Limits: `maxOutputTokens` 600 by default (200 to 1200 accepted), 300 provider calls a day, kill switch `LLM_DISABLED=1`.
- Vision provider choice and its data-retention terms remain an open decision (SPEC §16).

## Test Runtime and Scripts

`node:test` + `node:assert/strict`. `npm test` calls `node --experimental-transform-types --test '__tests__/**/*.test.ts'` directly; `scripts/run-tests.mjs` is a wrapper that adds that flag only when the Node version still accepts it (newer Node strips types by default) and takes file paths, but no npm script uses it. `npm run validate:catalogue` runs `scripts/validateCatalogue.ts`. `npm run lint` is `eslint`. package.json has no `"type": "module"`, so Node warns about reparsing `.ts` as ES modules. Tests import `../lib/*.ts` directly. Pure `lib/` logic is testable; page behaviour is not without new tooling. Server modules are tested with injected fakes (provider, clock, timer, log) or a fake `FetchLike`, so no key or network is needed.

## Styling

- Tailwind CSS 4.3.3 via `@import "tailwindcss"` in `app/globals.css`, with no config file; tokens in `@theme inline` (values in `component-inventory.md`, GlobalStyles). Dark mode follows `prefers-color-scheme`.
- Default Tailwind breakpoints (sm 640, md 768, lg 1024); only `sm:` and `lg:` are used.
- Fonts: Plus Jakarta Sans (body) and Geist Mono through `next/font/google`.
- Rules: Tailwind classes only; no CSS modules, styled-components, other UI libraries or inline `style` (runtime-only values excepted); shared colours go in `app/globals.css`. The written rule names black as the brand colour in README while the code and the project rule use the official teal palette.

## Images

- `next/image` is used for local files (`/logo-navbar.png`, `/hero-face-sample.webp`) and for product photos in `app/_components/ProductImage.tsx`. The upload preview uses a plain `<img>` with an ESLint disable, because its source is an object URL.
- **`next.config.ts` has no `images` block.** Local `public/` files need none. For a remote `src`, Next.js 16 requires the protocol, host and path to match `images.remotePatterns` (`node_modules/next/dist/docs/messages/next-image-unconfigured-host.md`). The 26 external product image URLs in `data/catalogue.json` span 13 distinct domains — `images.remotePatterns` entries are needed for all of them before `next/image` will serve them.
- Current product images: `productImageSrc` in `lib/recommendations.ts` accepts only in-app paths (`/...`); all 26 `image_url` values in the catalogue are absolute `https://` URLs and are rejected, so `ProductImage` always shows the generic SVG drawing. This is the active bug (intent `261217-product-image-fix`).
- Photo upload format: the page accepts `image/jpeg,image/png` up to 10 MB, `resizeImage` always outputs JPEG with the longest edge at most 1024 px at quality 0.92.

## External Services (runtime)

| Service | URL | Purpose |
|---|---|---|
| MediaPipe WASM CDN | cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm | FilesetResolver WASM (unpinned `@latest`) |
| MediaPipe models | storage.googleapis.com/mediapipe-models/ | BlazeFace face detector and FaceLandmarker |
| Google Fonts | fonts.gstatic.com | Fonts via `next/font/google` |
| Gemini API | generativelanguage.googleapis.com | Server-side only, recommend sentences (analyze later) |
| Groq API | api.groq.com | Server-side only, fallback |
| Product image CDNs (13 hosts) | scdn.speedsize.com, www.cetaphil.in, www.ceraveindia.com, images.ctfassets.net, www.laroche-posay.co.in, theordinary.com, plumgoodness.com, www.dotandkey.com, www.paulaschoice.in, www.cosrx.com, onemg.gumlet.io, images-static.nykaa.com, www.reequil.com | Product photos (not yet loading; blocked by IN_APP_PATH guard and missing remotePatterns) |

## Build Configuration

| Setting | Value |
|---|---|
| tsconfig target / moduleResolution / strict | ES2017 / bundler / true |
| Path alias | `@/*` → `./` |
| JSON imports | `resolveJsonModule` enabled; `app/api/recommend/route.ts` imports `@/data/catalogue.json` |
| Next.js `cacheComponents` | true (non-standard) |
| Next.js `partialPrefetching` | true (non-standard) |
| Turbopack rule | `*.css` through `@tailwindcss/turbopack` |
| `images.remotePatterns` | **absent** — must be added for the 13 product image hosts |

Next 16 caveat: `README.md` and `AGENTS.md` direct readers to `node_modules/next/dist/docs/` before writing Next.js code. A new server component that reads cookies, headers or other request-derived state must follow those `cacheComponents` rules; `sessionStorage` is client-only. Route handlers read their body inside the handler.

## Data

Catalogue data is a static JSON file (`data/catalogue.json`); no database. Photos are never stored anywhere; the analyze route must keep it that way (memory only).

## Environment and Secrets

- `process.env` is read only in `lib/llm/config.ts` (pinned by `recommendSecurity.test.ts`). `.env.example` lists seven server-only names with empty values. `.env.local` is gitignored; its contents were not opened this run, and the earlier note that it carried `NEXT_PUBLIC_`-prefixed keys is unverified now.
- Server code can use Node's global `fetch`. The Next.js `server-only` package is not installed; the server-only boundary is a static test over import graphs.

## Deployment (planned)

SPEC §12 and PLAN task E1: Vercel or equivalent; not started. No Dockerfile or CI. AI provider keys go in `.env.local` (gitignored) and host environment variables, server-only. The recommend limits (in-memory daily cap and cache) are per server instance, so they are best effort on serverless hosting.
