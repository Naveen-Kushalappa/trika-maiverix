# Code Structure — trika-maiverix (Daily Face)

## Package / Module Organization

Single package (`dailyface`) at workspace root. No monorepo, no workspaces.

```
trika-maiverix/
├── app/                    # Next.js App Router — pages and API routes
│   ├── layout.tsx          # Root layout (Geist fonts, dark mode body); metadata still "Create Next App"
│   ├── page.tsx            # Landing page — BOILERPLATE (not yet replaced)
│   ├── globals.css         # Tailwind v4 base + CSS custom properties
│   ├── favicon.ico
│   ├── api/
│   │   └── analyze/
│   │       └── route.ts    # POST /api/analyze — STUB
│   ├── upload/
│   │   ├── page.tsx        # Upload page (camera/file input, face check, resize, submit)
│   │   └── guide/
│   │       └── page.tsx    # Photo guidance page (tips list, privacy sentence)
│   └── report/
│       └── page.tsx        # Skin report page (reads sessionStorage)
│   (no app/consent/ — the consent route does not exist)
├── lib/                    # Helpers (no React, no Next.js dependencies)
│   ├── cameraCapture.ts    # Camera capture helper (browser-only)
│   ├── faceCheck.ts        # MediaPipe FaceDetector wrapper (browser-only)
│   ├── resizeImage.ts      # OffscreenCanvas resize (browser-only)
│   └── qualityMessages.ts  # Error string maps keyed by reason codes from spec §8
├── __tests__/              # node:test; one file per lib module
│   ├── cameraCapture.test.ts
│   ├── qualityMessages.test.ts
│   └── resizeImage.test.ts
├── public/                 # Default create-next-app SVGs
├── package.json, tsconfig.json, next.config.ts, eslint.config.mjs
└── SPEC.md, PLAN.md, tasks.csv, README.md
```

## File Classification

| File | Classification | Notes |
|---|---|---|
| app/layout.tsx | Layout / shell | Root HTML, fonts |
| app/page.tsx | Page | Boilerplate — to be replaced (task C2) |
| app/globals.css | Style | Tailwind import + CSS vars (skimmed only) |
| app/upload/page.tsx | Page (client component) | Core upload flow; real capture/upload boundary |
| app/upload/guide/page.tsx | Page (server component) | Static tips; no client logic |
| app/report/page.tsx | Page (client component) | Analysis display |
| app/api/analyze/route.ts | API route | Stub only |
| lib/cameraCapture.ts | Utility — browser-only | Camera capture helper, unit-tested |
| lib/faceCheck.ts | Utility — browser-only | MediaPipe singleton |
| lib/resizeImage.ts | Utility — browser-only | `calcScale` is unit-tested |
| lib/qualityMessages.ts | Config / constants | Error string maps |
| __tests__/*.test.ts | Test | 3 files, one per lib module (no faceCheck test) |

## Code Patterns

- **Client components**: Upload and report pages are `'use client'` — they use browser APIs (`useRef`, `useRouter`, `sessionStorage`).
- **Server components**: Guide page and layout have no directive and no browser API. A consent guard on the guide page needs either a client wrapper or a redirect from a client page.
- **Lazy dynamic imports**: `import('@/lib/faceCheck')` inside `handleSubmit` avoids bundling MediaPipe at page load.
- **State machine**: Upload page uses a `Status` union (`'idle' | 'preview' | 'submitting' | 'error'`).
- **Path alias**: `@/` resolves to workspace root.
- **Ponytail comments** mark deliberate simplifications; comments cross-reference SPEC.md sections.
- **No custom CSS**: Tailwind utilities only, dark mode via `dark:` variant; `data-testid` on interactive controls.
- **Error handling**: Try/catch around each async step in `handleSubmit`; each catch sets a user-visible error string and status `'error'`.
- **Conventions to preserve**: one `*.test.ts` per `lib/` module, branch naming `feat/<ID>-slug`, copy consistent with the existing disclaimer wording.
