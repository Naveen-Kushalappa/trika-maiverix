# Code Structure — trika-maiverix (Daily Face)

## Package / Module Organization

Single package (`dailyface`) at workspace root. No monorepo, no workspaces.

```
trika-maiverix/
├── app/                    # Next.js App Router — pages and API routes
│   ├── layout.tsx          # Root layout (fonts, body flex-col; SiteHeader, children, SiteFooter); metadata from lib/site.ts
│   ├── _components/
│   │   ├── BudgetSelector.tsx       # budget radio group (recommendations)
│   │   ├── ProductCard.tsx          # one recommended product (name, brand, price, ingredients, why, image)
│   │   ├── ProductImage.tsx         # product photo (next/image) or generic SVG drawing fallback
│   │   ├── ConsentGuard.tsx         # client guard redirecting to /consent
│   │   ├── ContentPage.tsx          # shell for the five text pages
│   │   ├── SiteHeader.tsx           # logo + nav from NAV_LINKS
│   │   ├── SiteFooter.tsx           # FOOTER_LINKS + disclaimer + Copyright
│   │   ├── Copyright.tsx            # 'use cache' year line
│   │   ├── HowItWorks.tsx, StepIcon.tsx        # homepage step cards
│   │   ├── FaceScanIllustration.tsx # homepage hero picture (decorative only; no camera logic)
│   │   └── Loader.tsx               # spinning ring
│   ├── page.tsx            # DailyFace homepage
│   ├── globals.css         # Tailwind v4 base + brand tokens
│   ├── favicon.ico, icon.png
│   ├── api/analyze/route.ts   # POST /api/analyze — real since PR #13 (not re-read this run)
│   ├── api/recommend/route.ts # POST /api/recommend — thin wrapper over lib/recommendService.ts
│   ├── consent/page.tsx    # Consent page (client)
│   ├── upload/page.tsx     # Upload page (camera/file input, face check, resize, submit; 501 lines)
│   │                       # Camera path calls lib/cameraCapture.openCamera (facingMode:'environment' — BUG)
│   ├── upload/guide/page.tsx # Photo guidance page (tips list; no camera logic)
│   ├── report/page.tsx     # Skin report page (reads sessionStorage; 228 lines)
│   ├── recommendations/page.tsx # Product recommendations (client, calls lib/recommendClient)
│   └── about, disclaimer, faq, privacy, terms  # ContentPage consumers
├── lib/                    # Helpers (no React, no Next.js dependencies)
│   ├── site.ts             # names, links, steps, shared layout classes
│   ├── pages.ts            # content-page text
│   ├── catalogue.ts        # Product types, step/tier/skin/concern vocabularies, tierForPrice (pure); CatalogueProduct.image_url is optional string
│   ├── ingredientMap.ts    # 34 ingredient IDs, synonyms, toIngredientId, LOOK_FOR/AVOID, lookFor, avoid (pure, 370 lines)
│   ├── recommend.ts        # candidates, score, pickByStep (pure, B3)
│   ├── recommendations.ts  # view logic: productImageSrc (IN_APP_PATH guard — BUG for https:// URLs), formatPrice, buildStepSections, etc.
│   ├── recommendClient.ts  # browser-side fetch wrapper for /api/recommend; RecommendError
│   ├── recommendInput.ts   # server: validate and clean the recommend body; ZONE_CODES
│   ├── recommendWhy.ts     # server: provider prompt, answer reader, template sentence, claim-word list
│   ├── recommendService.ts # server: whole recommend flow with injected deps; DEADLINE_MS
│   ├── readLimited.ts      # server: read a request body as text up to a byte limit (32 KB default)
│   ├── llm/                # server-only provider layer: types, config, budget, cache, gemini, groq
│   ├── explanationGuard.ts # guardExplanation (LLM "why" post-check)
│   ├── consent.ts          # Consent storage rules over a storage-like object (pure)
│   ├── cameraCapture.ts    # Camera capture helper (browser-only); openCamera hard-codes facingMode:'environment' (camera-switch bug)
│   ├── faceCheck.ts        # MediaPipe wrapper: face check and landmark skin read (browser-only, 489 lines)
│   ├── resizeImage.ts      # OffscreenCanvas resize (browser-only, 14 lines)
│   ├── qualityMessages.ts  # Error string maps keyed by reason codes from spec §8
│   ├── reportRows.ts       # readReportSource — NEXT_PUBLIC_REPORT_SOURCE reader (new since b1238a8)
│   ├── browserAnalysis.ts  # chooseAnalysisPath — browser-only analysis path selector (new since b1238a8)
│   ├── analyzeOutcome.ts   # decideAnalyzeOutcome — outcome decision from API response (new since b1238a8)
│   └── [analyzeService.ts, analyzeUpload.ts, analyzePrompt.ts, analyzeSummary.ts, contract.ts]
│                           # Added since b1238a8 for PR #13 (real analyze endpoint); not read this run
├── data/
│   ├── catalogue.json      # 63 products (up from 44); 26 have image_url as absolute https:// URLs
│   └── CATALOGUE_NOTES.md  # sourcing notes: prices and ingredient lists approximate
├── scripts/
│   ├── validateCatalogue.ts # npm run validate:catalogue
│   └── run-tests.mjs       # node --test wrapper (not wired into npm scripts)
├── __tests__/              # node:test; 30 files at c1e709a (was 21 at a80ea8f)
├── public/                 # logo-navbar.png, hero-face-sample.webp, create-next-app SVGs
├── .env.example            # seven server-only variable names (values empty)
├── package.json, tsconfig.json, next.config.ts, eslint.config.mjs
└── SPEC.md, PLAN.md, tasks.csv, README.md
```

Content-page text is edited in `lib/pages.ts` only; the browser title sits in each `app/<name>/page.tsx`, and link labels in `lib/site.ts`.

## File Classification

| File | Classification | Notes |
|---|---|---|
| app/layout.tsx | Layout / shell | Root HTML, fonts |
| app/page.tsx | Page (server component) | DailyFace homepage; How it works section at `#how-it-works` |
| app/_components/SiteHeader.tsx, SiteFooter.tsx, Copyright.tsx | Server components | Shared shell; links data-driven from lib/site.ts |
| app/_components/HowItWorks.tsx, StepIcon.tsx, FaceScanIllustration.tsx, Loader.tsx, ContentPage.tsx | Presentational components | No state; FaceScanIllustration is decorative only |
| app/_components/BudgetSelector.tsx | Client component | Controlled radio group |
| app/_components/ProductCard.tsx | Presentational component | No directive; runs in the client because its parent does |
| app/_components/ProductImage.tsx | Client component (`'use client'`) | Shows `next/image` when `productImageSrc` returns a non-null value, else generic SVG drawing |
| app/recommendations/page.tsx | Page (client component) | Analysis read, budget choice, request states |
| lib/site.ts | Config / constants | Plain module, node:test-loadable |
| app/consent/page.tsx | Page (client component) | Consent notice and agreement |
| app/_components/ConsentGuard.tsx | Client component | Redirects to /consent without consent |
| app/globals.css | Style | Tailwind import + brand tokens + dark-mode values |
| app/upload/page.tsx | Page (client component) | Core upload flow; real capture/upload boundary; 501 lines at c1e709a |
| app/upload/guide/page.tsx | Page (server component) | Static tips; no client logic |
| app/report/page.tsx | Page (client component) | Analysis display; local `Analysis` and `SkinAnalysis` types |
| app/api/analyze/route.ts | Controller / handler | Real since PR #13; not re-read this run |
| app/api/recommend/route.ts | Controller / handler | 23 lines; reads body with `readLimited`, 4.5 s abort timer, delegates to the service |
| lib/recommendService.ts | Service (server) | Orchestrates clean, pick, cache, providers, template; deps injected |
| lib/recommendInput.ts | Utility / validator (server) | Lenient cleaner; drops unknown values |
| lib/recommendWhy.ts | Utility (server) | Prompt, answer reader, template sentence |
| lib/readLimited.ts | Utility (server) | Text body reader with byte limit and abort signal |
| lib/llm/types.ts, config.ts, budget.ts, cache.ts | Types, configuration, utility (server-only) | Only `config.ts` reads `process.env` |
| lib/llm/gemini.ts, groq.ts | Adapters (server-only) | Plain `fetch`, text input only |
| lib/recommendClient.ts | Utility — browser-side | Imports nothing server-only |
| lib/cameraCapture.ts | Utility — browser-only | Camera capture helper; `openCamera` hard-codes `facingMode:'environment'` (**camera-switch bug**) |
| lib/faceCheck.ts | Utility — browser-only | MediaPipe singletons; `checkFace`, `analyzeSkinFromFile` |
| lib/resizeImage.ts | Utility — browser-only | `calcScale` is unit-tested |
| lib/qualityMessages.ts | Config / constants | Error string maps |
| lib/reportRows.ts | Utility (isomorphic) | `readReportSource` for NEXT_PUBLIC_REPORT_SOURCE |
| lib/browserAnalysis.ts | Utility — browser-only | `chooseAnalysisPath` — decides browser-only vs server analysis path |
| lib/analyzeOutcome.ts | Utility (isomorphic) | `decideAnalyzeOutcome` — outcome decision from API response |
| lib/catalogue.ts | Types / constants (pure) | `CatalogueProduct`, vocabularies, `tierForPrice`; `image_url?` is an optional string |
| lib/ingredientMap.ts | Pure rules module | IDs, name lookup, concern look-for/avoid; frozen tables |
| lib/recommend.ts | Pure rules module | Selection per SPEC §10 steps 3 to 5 |
| lib/recommendations.ts | View logic (pure) | Grouping, labels, price format, banner rule, **`productImageSrc` (the bug location)** |
| lib/consent.ts | Pure rules module | Consent helpers over `ConsentStorage` |
| data/catalogue.json | Data | **63 products**; shape per `CatalogueProduct`; **26 have `image_url` as absolute `https://` URLs** |
| scripts/validateCatalogue.ts | Script | Catalogue validator, run with Node type stripping |
| __tests__/*.test.ts | Test | See `code-quality-assessment.md` |

## Code Patterns

- **Client components**: Upload, report, consent, recommendations pages and `ProductImage` are `'use client'` — they use browser APIs (`useRouter`, `sessionStorage`, `useState`).
- **Server components**: Guide page and layout have no directive and no browser API. `FaceScanIllustration` is a pure server component with no camera logic.
- **Read after mount**: pages read `sessionStorage` in an effect and set state there, each with a short comment and an inline ESLint disable for `react-hooks/set-state-in-effect`.
- **Lazy dynamic imports**: `import('@/lib/faceCheck')` inside `handleSubmit` avoids bundling MediaPipe at page load.
- **State machine**: Upload page uses a `Status` union (`'idle' | 'preview' | 'submitting' | 'error' | 'camera'`) and `ErrorKind` (`'general' | 'retake' | 'retry'`); the recommendations page uses `'loading' | 'ready' | 'error' | 'invalid_analysis'`.
- **Ref for resized blob**: `resizedRef.current` holds the last-resized photo so `handleRetry` can resend it without re-running face check and without consuming consent again.
- **Path alias**: `@/` resolves to workspace root.
- **Ponytail comments** mark deliberate simplifications; comments cross-reference SPEC.md sections and FR/NFR ids.
- **No custom CSS**: Tailwind utilities only, dark mode via tokens or `dark:` variants; `data-testid` on interactive controls.
- **Shared layout classes**: pages take their shell from `lib/site.ts` instead of repeating padding.
- **Pure-module pattern (lib/ingredientMap.ts, lib/recommend.ts)**: `as const` tuples plus derived union types, frozen exported tables, exhaustive `Record<Union, ...>` maps.
- **Server-service pattern (B4, the model for an analyze service)**: route file is a wrapper that builds the deps once per process; the service takes `{ body, startedAt }` and a `deps` object and returns `{ status, body }`.
- **ProductImage fallback pattern**: `useState<string | null>` tracks the last failed `src`; on `onError` the state is set to that src so the same product's next render still tries its photo. The fallback SVG drawings are inline, one per `ProductStep`.
- **Camera-capture pattern**: `lib/cameraCapture.ts` is a thin browser-only module; `openCamera` currently hard-codes `facingMode: 'environment'`. The fix should change this function to either accept the facing mode as a parameter or change the default.

## Recommendations Conventions

- Logic that can be tested lives in `lib/`; pages and components stay thin.
- Modules in `lib/` import siblings with the `.ts` extension (`./catalogue.ts`), no React/Next. Client pages import via `@/lib/...`. Type-only imports use `import type`.
- Server-only code: `lib/llm/*`, `lib/recommendService.ts`, `lib/recommendWhy.ts`, `lib/recommendInput.ts`, `lib/readLimited.ts` and `app/api/`. No `server-only` package import is used; the boundary is enforced by a static test (`recommendSecurity.test.ts`).
- Route handler style: `app/api/recommend/route.ts` takes a plain `Request` and returns `Response.json(body, { status })`, with `try/finally` clearing its timer.
- Test conventions: `import { test } from 'node:test'`, `assert/strict`, plain `test()`, relative `.ts` imports, inline typed fixtures, shared fakes in `__tests__/recommendFakes.ts`.
