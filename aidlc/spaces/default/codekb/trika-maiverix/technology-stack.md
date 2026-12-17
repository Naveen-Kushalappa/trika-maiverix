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
| @mediapipe/tasks-vision | ^1.4.0 | `FaceDetector`, lazy-loaded in `lib/faceCheck.ts` |
| tailwindcss + @tailwindcss/turbopack | 4.3.3 | Styling |
| typescript | ^5 | Type checking |
| eslint + eslint-config-next | ^10 / 16.5.1 | Linting (core-web-vitals + typescript presets) |
| @types/node, @types/react, @types/react-dom | ^20 / ^19 / ^19 | Types |

Not present: zod, UI kit, icon library, state library, DOM/React test tooling (jsdom, Testing Library), LLM SDK (open decision, SPEC §16). SPEC §15 states a "zero new dependencies" posture.

## Test Runtime and Scripts

`node:test` + `node:assert/strict`. `npm test` calls `node --experimental-transform-types --test '__tests__/**/*.test.ts'` directly; `scripts/run-tests.mjs` is a wrapper that adds that flag only when the Node version still accepts it (newer Node strips types by default) and takes file paths, but no npm script uses it. `npm run validate:catalogue` runs `scripts/validateCatalogue.ts`. package.json has no `"type": "module"`, so Node warns about reparsing `.ts` as ES modules. Tests import `../lib/*.ts` directly. Pure `lib/` logic is testable; page behaviour is not without new tooling.

## Styling

- Tailwind CSS 4.3.3 via `@import "tailwindcss"` in `app/globals.css`, with no config file; tokens in `@theme inline` (values in `component-inventory.md`, GlobalStyles). Dark mode follows `prefers-color-scheme`.
- Default Tailwind breakpoints (sm 640, md 768, lg 1024); only `sm:` and `lg:` are used.
- Fonts: Plus Jakarta Sans (body) and Geist Mono through `next/font/google`.
- Rules: Tailwind classes only; no CSS modules, styled-components, other UI libraries or inline `style` (runtime-only values excepted); shared colours go in `app/globals.css`. The written rule names black as the brand colour while the code uses the official teal palette.

## Images

- `next/image` is used for two local files: `/logo-navbar.png` (fixed size) and `/hero-face-sample.webp` (`fill` with `sizes`). The upload preview uses a plain `<img>` with an ESLint disable, because its source is an object URL.
- `public/` also holds five unused create-next-app SVGs. There are no product images.
- `next.config.ts` has no `images` block. Local `public/` files need none. For a remote `src`, Next.js 16 requires the protocol, host and path to match `images.remotePatterns` (`node_modules/next/dist/docs/messages/next-image-unconfigured-host.md`). `images.domains` and the `priority` prop are listed as deprecated in `node_modules/next/dist/docs/app/api-reference/components/image.md`. `onError` works only in a client component.

## External Services (runtime)

| Service | URL | Purpose |
|---|---|---|
| MediaPipe WASM CDN | cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm | FilesetResolver WASM (unpinned `@latest`) |
| MediaPipe models | storage.googleapis.com/mediapipe-models/ | BlazeFace face detector; FaceLandmarker model also referenced |
| Google Fonts | fonts.gstatic.com | Fonts via `next/font/google` |

## Build Configuration

| Setting | Value |
|---|---|
| tsconfig target / moduleResolution / strict | ES2017 / bundler / true |
| Path alias | `@/*` → `./` |
| JSON imports | `resolveJsonModule` enabled; `lib/mockRecommend.ts` imports the catalogue with `with { type: 'json' }` |
| Next.js `cacheComponents` | true (non-standard) |
| Next.js `partialPrefetching` | true (non-standard) |
| Turbopack rule | `*.css` through `@tailwindcss/turbopack` |

Next 16 caveat: `README.md` and `AGENTS.md` direct readers to `node_modules/next/dist/docs/` before writing Next.js code. A new server component that reads cookies, headers or other request-derived state must follow those `cacheComponents` rules; `sessionStorage` is client-only.

## Data

Catalogue data is a static JSON file (`data/catalogue.json`); no database.

## Environment and Secrets

- No `process.env` read exists in `app/`, `lib/`, `__tests__/` or `scripts/`; no `env` block in `next.config.ts`; no `.env.example`.
- `.gitignore` ignores `.env*`. `.env.local` (local, untracked) holds `NEXT_PUBLIC_GROQ_API_KEY` and `NEXT_PUBLIC_GEMINI_API_KEY`. `NEXT_PUBLIC_` values are inlined into any client bundle that references them, which conflicts with SPEC §12, T8 and the project rule; server-only names are the safe pattern.
- LLM providers: no SDK (`@google/genai`, `groq-sdk`, `openai`) in `package.json`, no zod. Server code can use Node's global `fetch`. SPEC §15 records "zero new dependencies".
- The Next.js `server-only` package is not installed as a direct dependency; Next.js supports the `server-only` import marker for server modules (check the Next docs under `node_modules/next/dist/docs/` before relying on it).

## Deployment (planned)

SPEC §12 and PLAN task E1: Vercel or equivalent; not started. No Dockerfile or CI. AI provider keys go in `.env.local` (gitignored), server-only.
