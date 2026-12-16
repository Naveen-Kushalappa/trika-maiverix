# Code Structure — trika-maiverix (Daily Face)

## Package / Module Organization

Single package at workspace root (`name: dailyface`, `private: true`). No monorepo. No sub-packages.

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
│   │   ├── page.tsx        # Upload page (file input or camera, face check, resize, submit)
│   │   └── guide/
│   │       └── page.tsx    # Photo guidance page (tips list)
│   └── report/
│       └── page.tsx        # Skin report page (reads sessionStorage)
├── lib/                    # Pure helpers (no React, no Next.js dependencies)
│   ├── cameraCapture.ts    # getUserMedia + frame capture (SSR-safe guards)
│   ├── faceCheck.ts        # MediaPipe FaceDetector wrapper (browser-only)
│   ├── resizeImage.ts      # OffscreenCanvas resize (browser-only)
│   └── qualityMessages.ts  # Error string maps keyed by reason codes from spec §8
│   (planned) ingredientMap.ts  # Task B2 — concern → look-for / avoid ingredient IDs; not present
├── __tests__/              # Node.js built-in test runner; one file per lib module
│   ├── cameraCapture.test.ts
│   ├── qualityMessages.test.ts
│   └── resizeImage.test.ts
├── public/                 # Static SVG assets (Next.js and Vercel boilerplate)
├── SPEC.md                 # Product spec: §8 data contract, §9 catalogue + ingredient map, §10 rules
├── PLAN.md                 # Task list with IDs (A*, B*, C*, E*)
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
| app/upload/page.tsx | Page (client component) | Core upload flow; imports lib/cameraCapture since dde73a9 |
| app/upload/guide/page.tsx | Page (server component) | Static tips |
| app/report/page.tsx | Page (client component) | Analysis display; local `Concern` type with `type: string` |
| app/api/analyze/route.ts | API route | Stub only |
| lib/cameraCapture.ts | Utility — browser API wrapper, SSR-safe import | 4 exported functions |
| lib/faceCheck.ts | Utility — browser-only | MediaPipe singleton |
| lib/resizeImage.ts | Utility — browser-only | Pure; calcScale is unit-tested |
| lib/qualityMessages.ts | Config / constants | Error string maps; string-union types |
| __tests__/cameraCapture.test.ts | Test | 6 cases; mocks `navigator` and `OffscreenCanvas` on `globalThis` |
| __tests__/qualityMessages.test.ts | Test | 7 generated cases |
| __tests__/resizeImage.test.ts | Test | 5 cases |
| SPEC.md | Documentation / requirements | Source of truth for the ingredient map (§9) |

## Code Patterns

- **Client components**: Upload page and report page are explicitly marked `'use client'` — they use browser APIs (`useRef`, `useRouter`, `sessionStorage`).
- **Server components**: Guide page and layout are server components (no directive, no browser API).
- **Lazy dynamic imports**: `import('@/lib/faceCheck')` inside `handleSubmit` avoids bundling MediaPipe at page load.
- **State machine**: Upload page uses a `Status` union type with explicit transitions; since dde73a9 it is `'idle' | 'preview' | 'submitting' | 'error' | 'camera'`.
- **Path alias**: `@/` resolves to workspace root (tsconfig paths). App code imports lib modules as `@/lib/x` (no extension).
- **Ponytail comments**: Mark deliberate simplifications with upgrade notes (singleton detector, stub API).
- **Spec cross-references**: Comments link to SPEC.md section numbers (e.g. `// Reason codes from spec section 8`).
- **No custom CSS**: All styling via Tailwind utility classes; dark mode via `dark:` variant.
- **Error handling pattern**: Try/catch around each async step in `handleSubmit`; every catch sets a user-visible error string and status `'error'`.

### `lib/` module conventions (re-verified at dde73a9)

- **Named exports only**; no default exports in any lib module.
- **Spec vocabularies as string-literal unions**: `PhotoQualityReason` and `FaceCheckError` in `lib/qualityMessages.ts` spell spec §8 codes exactly, in snake_case.
- **Exhaustive maps via `Record<Union, T>`**: `QUALITY_MESSAGES: Record<PhotoQualityReason, string>` — the compiler rejects a missing key. This is the natural template for a concern-keyed map.
- **Small helpers exported for tests**: `calcScale` is exported from `lib/resizeImage.ts` with a `// Exported for unit testing` comment.
- **Doc comments**: `lib/cameraCapture.ts` uses a module header plus JSDoc on each function; older modules use one-line comments.
- **SSR-safe guards**: `isCameraSupported` checks `typeof navigator !== 'undefined'` before touching browser APIs; `faceCheck` and `resizeImage` assume a browser.
- **No validation or throwing in pure constant modules**; browser wrappers let platform errors (for example `NotAllowedError`) propagate to the caller.

### Test conventions (re-verified at dde73a9)

- File per module: `__tests__/<module>.test.ts`.
- `import { test } from 'node:test'` and `import assert from 'node:assert/strict'`; no `describe` blocks.
- Lib modules are imported by relative path **with** the `.ts` extension (`'../lib/qualityMessages.ts'`), which `allowImportingTsExtensions: true` permits and Node's `--experimental-transform-types` requires.
- Spec-driven loops: `qualityMessages.test.ts` declares the spec §8 values `as const` and generates one `test()` per value, so the test fails if a spec code has no entry.
- Globals are mocked by assignment (`Object.defineProperty(globalThis, 'navigator', ...)`, `globalThis.OffscreenCanvas = ...`) and restored in `finally`.
- No test framework, mocking library, or coverage tool is installed.
