# Code Structure — trika-maiverix (Daily Face)

## Package / Module Organization

Single package at workspace root. No monorepo. No sub-packages.

```
trika-maiverix/
├── app/                    # Next.js App Router — pages and API routes
│   ├── layout.tsx          # Root layout (Geist fonts, dark mode body)
│   ├── page.tsx            # Landing page — BOILERPLATE (not yet replaced)
│   ├── globals.css         # Tailwind v4 base + CSS custom properties
│   ├── favicon.ico
│   ├── api/
│   │   └── analyze/
│   │       └── route.ts    # POST /api/analyze — STUB
│   ├── upload/
│   │   ├── page.tsx        # Upload page (file input, face check, resize, submit)
│   │   └── guide/
│   │       └── page.tsx    # Photo guidance page (tips list)
│   └── report/
│       └── page.tsx        # Skin report page (reads sessionStorage)
├── lib/                    # Pure helpers (no React, no Next.js dependencies)
│   ├── faceCheck.ts        # MediaPipe FaceDetector wrapper (browser-only)
│   ├── resizeImage.ts      # OffscreenCanvas resize (browser-only)
│   └── qualityMessages.ts  # Error string maps keyed by reason codes from spec §8
├── __tests__/              # Node.js built-in test runner; one file per lib module
│   ├── qualityMessages.test.ts
│   └── resizeImage.test.ts
├── public/                 # Static SVG assets (Next.js and Vercel boilerplate)
├── package.json
├── tsconfig.json
├── next.config.ts
└── eslint.config.mjs
```

## File Classification

| File | Classification | Notes |
|---|---|---|
| app/layout.tsx | Layout / shell | Root HTML, fonts |
| app/page.tsx | Page | Boilerplate — to be replaced (task C2) |
| app/globals.css | Style | Tailwind import + CSS vars |
| app/upload/page.tsx | Page (client component) | Core upload flow |
| app/upload/guide/page.tsx | Page (server component) | Static tips |
| app/report/page.tsx | Page (client component) | Analysis display |
| app/api/analyze/route.ts | API route | Stub only |
| lib/faceCheck.ts | Utility — browser-only | MediaPipe singleton |
| lib/resizeImage.ts | Utility — browser-only | Pure; calcScale is unit-tested |
| lib/qualityMessages.ts | Config / constants | Error string maps |
| __tests__/qualityMessages.test.ts | Test | 7 assertions |
| __tests__/resizeImage.test.ts | Test | 5 assertions |

## Code Patterns

- **Client components**: Upload page and report page are explicitly marked `'use client'` — they use browser APIs (`useRef`, `useRouter`, `sessionStorage`).
- **Server components**: Guide page and layout are server components (no directive, no browser API).
- **Lazy dynamic imports**: `import('@/lib/faceCheck')` inside `handleSubmit` avoids bundling MediaPipe at page load.
- **State machine**: Upload page uses a `Status` union type (`'idle' | 'preview' | 'submitting' | 'error'`) with explicit transitions.
- **Path alias**: `@/` resolves to workspace root (tsconfig paths).
- **Ponytail comments**: Mark deliberate simplifications with upgrade notes (singleton detector, stub API).
- **Spec cross-references**: Comments link to SPEC.md section numbers (e.g. `// Reason codes from spec section 8`).
- **No custom CSS**: All styling via Tailwind utility classes; dark mode via `dark:` variant.
- **Error handling pattern**: Try/catch around each async step in `handleSubmit`; every catch sets a user-visible error string and status `'error'`.
