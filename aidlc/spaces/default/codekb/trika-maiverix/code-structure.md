# Code Structure — trika-maiverix (Daily Face)

## Package / Module Organization

Single package (`dailyface`) at workspace root. No monorepo, no workspaces.

```
trika-maiverix/
├── app/                    # Next.js App Router — pages and API routes
│   ├── layout.tsx          # Root layout (fonts, body flex-col; SiteHeader, children, SiteFooter); metadata from lib/site.ts
│   ├── _components/
│   │   ├── BudgetSelector.tsx       # budget radio group (recommendations)
│   │   ├── ProductCard.tsx          # one recommended product (text only)
│   │   ├── ConsentGuard.tsx         # client guard redirecting to /consent
│   │   ├── ContentPage.tsx          # shell for the five text pages
│   │   ├── SiteHeader.tsx           # logo + nav from NAV_LINKS
│   │   ├── SiteFooter.tsx           # FOOTER_LINKS + disclaimer + Copyright
│   │   ├── Copyright.tsx            # 'use cache' year line
│   │   ├── HowItWorks.tsx, StepIcon.tsx        # homepage step cards
│   │   ├── FaceScanIllustration.tsx # homepage hero picture
│   │   └── Loader.tsx               # spinning ring
│   ├── page.tsx            # DailyFace homepage
│   ├── globals.css         # Tailwind v4 base + brand tokens
│   ├── favicon.ico, icon.png
│   ├── api/analyze/route.ts # POST /api/analyze — STUB
│   ├── consent/page.tsx    # Consent page (client)
│   ├── upload/page.tsx     # Upload page (camera/file input, face check, resize, submit)
│   ├── upload/guide/page.tsx # Photo guidance page (tips list, privacy sentence)
│   ├── report/page.tsx     # Skin report page (reads sessionStorage)
│   ├── recommendations/page.tsx # Product recommendations (client, on the mock)
│   └── about, disclaimer, faq, privacy, terms  # ContentPage consumers
├── lib/                    # Helpers (no React, no Next.js dependencies)
│   ├── site.ts             # names, links, steps, shared layout classes
│   ├── pages.ts            # content-page text
│   ├── catalogue.ts        # Product types, step/tier/skin/concern vocabularies, tierForPrice (pure)
│   ├── ingredientMap.ts    # 34 ingredient IDs, synonyms, toIngredientId, LOOK_FOR/AVOID, lookFor, avoid (pure, 370 lines)
│   ├── recommend.ts        # candidates, score, pickByStep (pure, B3)
│   ├── recommendations.ts  # view logic of the recommendations page (pure)
│   ├── mockRecommend.ts    # stand-in for POST /api/recommend
│   ├── explanationGuard.ts # guardExplanation (LLM "why" post-check)
│   ├── consent.ts          # Consent storage rules over a storage-like object (pure)
│   ├── cameraCapture.ts    # Camera capture helper (browser-only)
│   ├── faceCheck.ts        # MediaPipe wrapper (browser-only)
│   ├── resizeImage.ts      # OffscreenCanvas resize (browser-only)
│   └── qualityMessages.ts  # Error string maps keyed by reason codes from spec §8
├── data/
│   ├── catalogue.json      # 44 products, bare JSON array
│   └── CATALOGUE_NOTES.md  # sourcing notes: prices and ingredient lists approximate
├── scripts/
│   ├── validateCatalogue.ts # npm run validate:catalogue
│   └── run-tests.mjs       # node --test wrapper (not wired into npm scripts)
├── __tests__/              # node:test; 13 files, roughly one per lib module (no test for the route handler)
├── public/                 # logo-navbar.png, hero-face-sample.webp, create-next-app SVGs; no product images
├── package.json, tsconfig.json, next.config.ts, eslint.config.mjs
└── SPEC.md, PLAN.md, tasks.csv, README.md
```

## File Classification

| File | Classification | Notes |
|---|---|---|
| app/layout.tsx | Layout / shell | Root HTML, fonts |
| app/page.tsx | Page (server component) | DailyFace homepage; How it works section at `#how-it-works` |
| app/_components/SiteHeader.tsx, SiteFooter.tsx, Copyright.tsx | Server components | Shared shell; links data-driven from lib/site.ts |
| app/_components/HowItWorks.tsx, StepIcon.tsx, FaceScanIllustration.tsx, Loader.tsx, ContentPage.tsx | Presentational components | No state |
| app/_components/BudgetSelector.tsx | Client component | Controlled radio group |
| app/_components/ProductCard.tsx | Presentational component | No directive; runs in the client because its parent does |
| app/recommendations/page.tsx | Page (client component) | Analysis read, budget choice, request states |
| lib/site.ts | Config / constants | Plain module, node:test-loadable |
| app/consent/page.tsx | Page (client component) | Consent notice and agreement |
| app/_components/ConsentGuard.tsx | Client component | Redirects to /consent without consent |
| app/globals.css | Style | Tailwind import + brand tokens + dark-mode values |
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
| lib/recommend.ts | Pure rules module | Selection per SPEC §10 steps 3 to 5 |
| lib/recommendations.ts | View logic (pure) | Grouping, labels, price format, banner rule |
| lib/mockRecommend.ts | Mock service | Fixed picks over the real catalogue |
| lib/consent.ts | Pure rules module | Consent helpers over `ConsentStorage` |
| data/catalogue.json | Data | 44 products; shape per `CatalogueProduct` |
| scripts/validateCatalogue.ts | Script | Catalogue validator, run with Node type stripping |
| __tests__/*.test.ts | Test | See `code-quality-assessment.md` |

## Code Patterns

- **Client components**: Upload, report, consent and recommendations pages are `'use client'` — they use browser APIs (`useRouter`, `sessionStorage`).
- **Server components**: Guide page and layout have no directive and no browser API.
- **Read after mount**: pages read `sessionStorage` in an effect and set state there, each with a short comment and an inline ESLint disable for `react-hooks/set-state-in-effect`.
- **Lazy dynamic imports**: `import('@/lib/faceCheck')` inside `handleSubmit` avoids bundling MediaPipe at page load.
- **State machine**: Upload page uses a `Status` union (`'idle' | 'preview' | 'submitting' | 'error'`); the recommendations page uses `'loading' | 'ready' | 'error'`.
- **Path alias**: `@/` resolves to workspace root.
- **Ponytail comments** mark deliberate simplifications; comments cross-reference SPEC.md sections.
- **No custom CSS**: Tailwind utilities only, dark mode via tokens or `dark:` variants; `data-testid` on interactive controls.
- **Shared layout classes**: pages take their shell from `lib/site.ts` instead of repeating padding.
- **Error handling**: Try/catch around each async step in `handleSubmit`; each catch sets a user-visible error string and status `'error'`.
- **Pure-module pattern (lib/ingredientMap.ts, lib/recommend.ts)**: `as const` tuples plus derived union types, frozen exported tables, exhaustive `Record<Union, ...>` maps, untrusted input cleaned before use, fresh results, header comment citing FR/BR requirement IDs.
- **Conventions to preserve**: one `*.test.ts` per `lib/` module, branch naming `feat/<ID>-slug`, copy consistent with the existing disclaimer wording.

## Recommendations Conventions
- Logic that can be tested lives in `lib/recommendations.ts`; the page and components stay thin, because there is no tool to test rendered markup.
- Modules in `lib/` import siblings with the `.ts` extension (`./catalogue.ts`), no React/Next. Client pages import via `@/lib/...`. Type-only imports use `import type`.
- Still to come: `app/api/recommend/route.ts` and a server-only provider layer in `lib/` (B4). Nothing under `lib/` imports `server-only` or reads `process.env` today; every `lib/` module is either pure or browser-only.
- Route handler style (`app/api/analyze/route.ts`): `import type { NextRequest } from 'next/server'`, `export async function POST(req: NextRequest)`, `Response.json(...)`, a `// ponytail:` comment on a simplification. Logic worth testing belongs in `lib/` because routes and pages have no automated tests.
- Test conventions: `import { test } from 'node:test'`, `assert/strict`, plain `test()`, relative `.ts` imports, inline typed fixtures (`recommend.test.ts` builds products with a `product(over)` factory), the catalogue read with `readFileSync('data/catalogue.json')`; no current test mocks a global.
- Test style: `node:test` `test(...)` with `assert/strict`; fixtures built inline as typed product objects.
