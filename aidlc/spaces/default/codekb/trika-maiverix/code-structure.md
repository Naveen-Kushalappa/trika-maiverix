# Code Structure — trika-maiverix (Daily Face)

## Package / Module Organization

Single package (`dailyface`) at workspace root. No monorepo, no workspaces.

```
trika-maiverix/
├── app/                    # Next.js App Router — pages and API routes
│   ├── layout.tsx          # Root layout (Geist fonts, body flex-col; SiteHeader, children, SiteFooter); metadata from lib/site.ts
│   ├── _components/
│   │   ├── ConsentGuard.tsx  # client guard redirecting to /consent
│   │   ├── SiteHeader.tsx    # brand + nav from NAV_LINKS
│   │   ├── SiteFooter.tsx    # FOOTER_LINKS + disclaimer + Copyright
│   │   └── Copyright.tsx     # 'use cache' year line
│   ├── page.tsx            # DailyFace homepage (hero, How it works text list)
│   ├── globals.css         # Tailwind v4 base + CSS custom properties
│   ├── favicon.ico
│   ├── api/
│   │   └── analyze/
│   │       └── route.ts    # POST /api/analyze — STUB
│   ├── consent/
│   │   └── page.tsx        # Consent page (client)
│   ├── upload/
│   │   ├── page.tsx        # Upload page (camera/file input, face check, resize, submit)
│   │   └── guide/
│   │       └── page.tsx    # Photo guidance page (tips list, privacy sentence)
│   └── report/
│       └── page.tsx        # Skin report page (reads sessionStorage)
├── lib/                    # Helpers (no React, no Next.js dependencies)
│   ├── catalogue.ts        # Product types, step/tier/skin/concern vocabularies, tierForPrice (pure)
│   ├── ingredientMap.ts    # 34 ingredient IDs, synonyms, toIngredientId, LOOK_FOR/AVOID, lookFor, avoid (pure, 370 lines)
│   ├── consent.ts          # Consent storage rules over a storage-like object (pure)
│   ├── cameraCapture.ts    # Camera capture helper (browser-only)
│   ├── faceCheck.ts        # MediaPipe FaceDetector wrapper (browser-only)
│   ├── resizeImage.ts      # OffscreenCanvas resize (browser-only)
│   └── qualityMessages.ts  # Error string maps keyed by reason codes from spec §8
├── data/
│   ├── catalogue.json      # 44 products, bare JSON array
│   └── CATALOGUE_NOTES.md  # sourcing notes: prices and ingredient lists approximate
├── scripts/
│   ├── validateCatalogue.ts # npm run validate:catalogue
│   └── run-tests.mjs       # node --test wrapper (not wired into npm scripts)
├── __tests__/              # node:test; one file per lib module
│   ├── cameraCapture.test.ts, consent.test.ts, ingredientMap.test.ts
│   ├── site.ts             # APP_NAME, DISCLAIMER, NAV_LINKS, FOOTER_LINKS, HOW_IT_WORKS_STEPS, copyrightLine
│   ├── cameraCapture.ts    # Camera capture helper (browser-only)
│   ├── faceCheck.ts        # MediaPipe FaceDetector wrapper (browser-only)
│   ├── resizeImage.ts      # OffscreenCanvas resize (browser-only)
│   ├── qualityMessages.ts  # Error string maps keyed by reason codes from spec §8
│   ├── consent.ts          # Consent rules and CONSENT_NOTICE (pure, tested)
│   ├── catalogue.ts        # Catalogue types, step/tier/skin/concern vocab, tierForPrice
│   ├── ingredientMap.ts    # 34 ingredient IDs, synonyms, LOOK_FOR/AVOID, lookFor(), avoid() (370 lines)
│   ├── explanationGuard.ts # guardExplanation (LLM "why" post-check)
│   └── pages.ts            # content-page text
├── data/                   # catalogue.json (44 products), CATALOGUE_NOTES.md (outside this scan's deep set)
├── scripts/                # validateCatalogue.ts (npm run validate:catalogue), run-tests.mjs
├── __tests__/              # node:test; roughly one file per lib module (9 files)
│   ├── site.test.ts, layout.test.ts, pages.test.ts   # links, layout class tokens, page source greps
│   ├── ingredientMap.test.ts, explanationGuard.test.ts
│   └── cameraCapture, consent, qualityMessages, resizeImage tests
├── public/                 # next.svg, vercel.svg, file.svg, globe.svg, window.svg (create-next-app defaults; no logo)
├── package.json, tsconfig.json, next.config.ts, eslint.config.mjs
└── SPEC.md, PLAN.md, tasks.csv, README.md
```

## File Classification

| File | Classification | Notes |
|---|---|---|
| app/layout.tsx | Layout / shell | Root HTML, fonts |
| app/page.tsx | Page (server component) | DailyFace homepage; How it works section at `#how-it-works` |
| app/_components/SiteHeader.tsx, SiteFooter.tsx, Copyright.tsx | Server components | Shared shell; links data-driven from lib/site.ts |
| lib/site.ts | Config / constants | Plain module, node:test-loadable |
| app/consent/page.tsx | Page (client component) | Consent notice and agreement |
| app/_components/ConsentGuard.tsx | Client component | Redirects to /consent without consent |
| app/globals.css | Style | Tailwind import + CSS vars + dark-mode tokens |
| app/upload/page.tsx | Page (client component) | Core upload flow; real capture/upload boundary |
| app/upload/guide/page.tsx | Page (server component) | Static tips; no client logic |
| app/report/page.tsx | Page (client component) | Analysis display |
| app/api/analyze/route.ts | API route | Stub only |
| lib/cameraCapture.ts | Utility — browser-only | Camera capture helper, unit-tested |
| lib/faceCheck.ts | Utility — browser-only | MediaPipe singleton |
| lib/resizeImage.ts | Utility — browser-only | `calcScale` is unit-tested |
| lib/qualityMessages.ts | Config / constants | Error string maps |
| lib/catalogue.ts | Types / constants (pure) | `CatalogueProduct`, vocabularies, `tierForPrice` |
| lib/ingredientMap.ts | Pure rules module | IDs, name lookup, concern look-for/avoid; frozen tables |
| lib/consent.ts | Pure rules module | Consent helpers over `ConsentStorage` |
| data/catalogue.json | Data | 44 products; shape per `CatalogueProduct` |
| scripts/validateCatalogue.ts | Script | Catalogue validator, run with Node type stripping |
| __tests__/*.test.ts | Test | 5 files, one per lib module except faceCheck (22 tests in ingredientMap, 10 consent, 6 cameraCapture, 5 resizeImage) |

## Code Patterns

- **Client components**: Upload and report pages are `'use client'` — they use browser APIs (`useRef`, `useRouter`, `sessionStorage`).
- **Server components**: Guide page and layout have no directive and no browser API. A consent guard on the guide page needs either a client wrapper or a redirect from a client page.
- **Lazy dynamic imports**: `import('@/lib/faceCheck')` inside `handleSubmit` avoids bundling MediaPipe at page load.
- **State machine**: Upload page uses a `Status` union (`'idle' | 'preview' | 'submitting' | 'error'`).
- **Path alias**: `@/` resolves to workspace root.
- **Ponytail comments** mark deliberate simplifications; comments cross-reference SPEC.md sections.
- **No custom CSS**: Tailwind utilities only, dark mode via `dark:` variant; `data-testid` on interactive controls.
- **Error handling**: Try/catch around each async step in `handleSubmit`; each catch sets a user-visible error string and status `'error'`.
- **Pure-module pattern (lib/ingredientMap.ts)**: `as const` tuples plus derived union types, `Object.freeze` on exported tables, exhaustive `Record<ConcernType, ...>` maps, private `Set`/`Map` lookups (no prototype keys), untrusted input cleaned before use, results returned as fresh sorted arrays, header comment citing FR/BR requirement IDs. B3 should follow it.
- **Conventions to preserve**: one `*.test.ts` per `lib/` module, branch naming `feat/<ID>-slug`, copy consistent with the existing disclaimer wording.

## Recommendations Conventions (product-recommendations scan, 2026-12-16)
- Pure rules modules in `lib/` import siblings with the `.ts` extension (`./catalogue.ts`), no React/Next, no I/O; they frozen-export tables and document requirement IDs (FR/BR/NFR) in comments. Client pages import via `@/lib/...`.
- New work lands as: pure selection functions in `lib/` (new file, plus a `__tests__/<name>.test.ts`), `app/api/recommend/route.ts`, `app/recommendations/page.tsx`, report link in `app/report/page.tsx`. Type-only imports use `import type`.
- Test style: `node:test` `test(...)` with `assert/strict`; fixtures built inline as typed `CatalogueProduct` objects (`__tests__/explanationGuard.test.ts`).

## Additions (responsive-spacing scan, 2026-12-16)
- `app/_components/`: ConsentGuard, ContentPage, Copyright, SiteFooter, SiteHeader, StepIcon.
- Routes: `app/{about,disclaimer,faq,privacy,terms}/page.tsx` (ContentPage consumers), plus consent, upload, upload/guide, report, api/analyze.
- `lib/site.ts` (links, steps, wording), `lib/pages.ts` (content-page text). Tests: `__tests__/site.test.ts`, `__tests__/pages.test.ts` (source-text greps, no class assertions).
- Pattern: Tailwind v4 utility classes inline in TSX; no CSS modules, no shared container component, so wrapper padding is repeated per page.
