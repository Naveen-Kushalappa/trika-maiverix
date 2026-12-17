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
│   │   ├── FaceScanIllustration.tsx # homepage hero picture
│   │   └── Loader.tsx               # spinning ring
│   ├── page.tsx            # DailyFace homepage
│   ├── globals.css         # Tailwind v4 base + brand tokens
│   ├── icon.png
│   ├── api/analyze/route.ts   # POST /api/analyze — thin wrapper over lib/analyzeService.ts (21 lines)
│   ├── api/recommend/route.ts # POST /api/recommend — thin wrapper over lib/recommendService.ts
│   ├── consent/page.tsx    # Consent page (client)
│   ├── upload/page.tsx     # Upload page (camera/file input, face check, resize, submit, retake, retry; 477 lines)
│   ├── upload/guide/page.tsx # Photo guidance page (tips list, "no filters")
│   ├── report/page.tsx     # Skin report page with edit and allergy panel (423 lines)
│   ├── recommendations/page.tsx # Products and AM/PM routine (client, 252 lines)
│   └── about, disclaimer, faq, privacy, terms  # ContentPage consumers
├── lib/                    # Helpers (no React, no Next.js dependencies)
│   ├── contract.ts         # SPEC §8 vocabularies, types and strict validator (server and browser)
│   ├── analyzeService.ts   # server: whole analyze flow with injected deps
│   ├── analyzeUpload.ts    # server: multipart read, 4 MB limit, JPEG/PNG from first bytes
│   ├── analyzePrompt.ts    # server: fixed prompt and JSON schema
│   ├── analyzeSummary.ts   # server: summary checks and template summary
│   ├── analyzeOutcome.ts   # browser: what the upload page does with the answer
│   ├── qualityMessages.ts  # message maps: quality reasons, API errors, fallbacks, face check
│   ├── reportRows.ts       # rows of the report's Skin analysis section; display-source flag
│   ├── userEdits.ts        # df_edits: skin type, removed concerns, allergies
│   ├── routine.ts          # rules-based AM/PM routine (US-7)
│   ├── site.ts             # names, links, steps, shared layout classes
│   ├── pages.ts            # content-page text
│   ├── catalogue.ts        # Product types, step/tier/skin/concern vocabularies, tierForPrice (pure)
│   ├── ingredientMap.ts    # 34 ingredient IDs, synonyms, toIngredientId, LOOK_FOR/AVOID, lookFor, avoid (pure, 370 lines)
│   ├── recommend.ts        # candidates, score, pickByStep (pure, B3)
│   ├── recommendations.ts  # view logic: productImageSrc, formatPrice, buildStepSections, banner rule
│   ├── recommendClient.ts  # browser-side fetch wrapper for /api/recommend; RecommendError
│   ├── recommendInput.ts   # server: validate and clean the recommend body; ZONE_CODES
│   ├── recommendWhy.ts     # server: provider prompt, answer reader, template sentence, claim-word list
│   ├── recommendService.ts # server: whole recommend flow with injected deps; DEADLINE_MS
│   ├── readLimited.ts      # server: read a body up to a byte limit, as bytes or as text
│   ├── llm/                # server-only provider layer: types, config, budget, cache, gemini, groq
│   ├── explanationGuard.ts # guardExplanation (LLM "why" post-check)
│   ├── consent.ts          # Consent storage rules over a storage-like object (pure)
│   ├── cameraCapture.ts    # Camera capture helper (browser-only)
│   ├── faceCheck.ts        # MediaPipe wrapper: face count and landmark skin read (browser-only, 489 lines)
│   └── resizeImage.ts      # OffscreenCanvas resize (browser-only, 14 lines)
├── data/
│   ├── catalogue.json      # 63 products; 26 have image_url as absolute https:// URLs
│   ├── updated prods.json  # not examined
│   └── CATALOGUE_NOTES.md  # sourcing notes: prices and ingredient lists approximate
├── scripts/
│   ├── validateCatalogue.ts # npm run validate:catalogue
│   └── run-tests.mjs       # node --test wrapper (not wired into npm scripts)
├── __tests__/              # node:test; 32 files: 30 *.test.ts and two fakes helpers
├── public/                 # logo-navbar.png, hero-face-sample.webp, create-next-app SVGs
├── .env.example            # eight server-only variable names (values empty) and one commented display flag
├── package.json, tsconfig.json, next.config.ts, eslint.config.mjs
└── SPEC.md, PLAN.md, tasks.csv, README.md
```

There is no `mocks/` folder.

Content-page text is edited in `lib/pages.ts` only; the browser title sits in each `app/<name>/page.tsx`, and link labels in `lib/site.ts`.

## File Classification

| File | Classification | Notes |
|---|---|---|
| app/layout.tsx | Layout / shell | Root HTML, fonts |
| app/page.tsx | Page (server component) | DailyFace homepage; How it works section at `#how-it-works` |
| app/_components/SiteHeader.tsx, SiteFooter.tsx, Copyright.tsx | Server components | Shared shell; links data-driven from lib/site.ts |
| app/_components/HowItWorks.tsx, StepIcon.tsx, FaceScanIllustration.tsx, Loader.tsx, ContentPage.tsx | Presentational components | No state |
| app/_components/BudgetSelector.tsx | Client component | Controlled radio group |
| app/_components/ProductCard.tsx | Presentational component | No directive; runs in the client because its parent does |
| app/_components/ProductImage.tsx | Client component (`'use client'`) | Photo or drawing; `failedSrc` state prevents an error loop |
| app/recommendations/page.tsx | Page (client component) | Analysis and edits read, budget choice, request states, routine section |
| lib/site.ts | Config / constants | Plain module, node:test-loadable |
| app/consent/page.tsx | Page (client component) | Consent notice and agreement |
| app/_components/ConsentGuard.tsx | Client component | Redirects to /consent without consent |
| app/globals.css | Style | Tailwind import + brand tokens + dark-mode values |
| app/upload/page.tsx | Page (client component) | Core upload flow; real capture/upload boundary |
| app/upload/guide/page.tsx | Page (server component) | Static tips; no client logic |
| app/report/page.tsx | Page (client component) | Analysis display and editing; local `Analysis` and `SkinAnalysis` types |
| app/api/analyze/route.ts | Controller / handler | Reads the photo, 18 s abort timer, delegates to the service |
| app/api/recommend/route.ts | Controller / handler | 23 lines; reads body with `readLimited`, 4.5 s abort timer, delegates to the service |
| lib/analyzeService.ts | Service (server) | Attempts, deadlines, validation, summary, log lines; deps injected |
| lib/analyzeUpload.ts, analyzePrompt.ts, analyzeSummary.ts | Utility (server) | Photo reader, prompt and schema, summary rules |
| lib/contract.ts | Model / validator (shared) | The only strict §8 validator |
| lib/analyzeOutcome.ts | Pure decision module (browser) | `report`, `retake` or `error` |
| lib/qualityMessages.ts | Config / constants (shared) | Message maps |
| lib/reportRows.ts | View logic (pure) | Merges AI and browser findings into rows |
| lib/userEdits.ts | Pure rules module (shared) | Edits and the closed allergy list |
| lib/routine.ts | Pure rules module | Morning and night steps |
| lib/recommendService.ts | Service (server) | Orchestrates clean, pick, cache, providers, template; deps injected |
| lib/recommendInput.ts | Utility / validator (server) | Lenient cleaner; drops unknown values |
| lib/recommendWhy.ts | Utility (server) | Prompt, answer reader, template sentence |
| lib/readLimited.ts | Utility (server) | Byte and text body readers with limit and abort signal |
| lib/llm/types.ts, config.ts, budget.ts, cache.ts | Types, configuration, utility (server-only) | Only `config.ts` reads `process.env` |
| lib/llm/gemini.ts, groq.ts | Adapters (server-only) | Plain `fetch`; text and one optional image |
| lib/recommendClient.ts | Utility — browser-side | Imports nothing server-only |
| lib/cameraCapture.ts | Utility — browser-only | Camera capture helper, unit-tested |
| lib/faceCheck.ts | Utility — browser-only | MediaPipe singletons; `checkFace`, `analyzeSkinFromFile` |
| lib/resizeImage.ts | Utility — browser-only | `calcScale` is unit-tested |
| lib/catalogue.ts | Types / constants (pure) | `CatalogueProduct`, vocabularies, `tierForPrice`; `image_url?` is an optional string |
| lib/ingredientMap.ts | Pure rules module | IDs, name lookup, concern look-for/avoid; frozen tables |
| lib/recommend.ts | Pure rules module | Selection per SPEC §10 steps 3 to 5 |
| lib/recommendations.ts | View logic (pure) | Grouping, labels, price format, banner rule, `productImageSrc` |
| lib/consent.ts | Pure rules module | Consent helpers over `ConsentStorage` |
| data/catalogue.json | Data | 63 products; shape per `CatalogueProduct` |
| scripts/validateCatalogue.ts | Script | Catalogue validator, run with Node type stripping |
| __tests__/*.test.ts | Test | See `code-quality-assessment.md` |

## Code Patterns

- **Client components**: Upload, report, consent, recommendations pages and `ProductImage` are `'use client'` — they use browser APIs (`useRouter`, `sessionStorage`, `useState`).
- **Server components**: Guide page and layout have no directive and no browser API.
- **Read after mount**: pages read `sessionStorage` in an effect and set state there, each with a short comment and an inline ESLint disable for `react-hooks/set-state-in-effect`.
- **Lazy dynamic imports**: `import('@/lib/faceCheck')` inside `handleSubmit` avoids bundling MediaPipe at page load.
- **State machine**: Upload page uses a `Status` union (`'idle' | 'preview' | 'submitting' | 'error' | 'camera'`) and an `ErrorKind` (`'general' | 'retake' | 'retry'`); the recommendations page uses `'loading' | 'ready' | 'error' | 'invalid_analysis'`.
- **Pure decision module**: page decisions that need tests move to `lib/` (`decideAnalyzeOutcome`, `buildSkinRows`, `applyEdits`); the page only acts on the result.
- **Fixed messages by code**: user text comes from exhaustive `Record` maps in `lib/qualityMessages.ts`; model or provider text is never shown for a failure.
- **Path alias**: `@/` resolves to workspace root.
- **Ponytail comments** mark deliberate simplifications; comments cross-reference SPEC.md sections and FR/NFR ids.
- **No custom CSS**: Tailwind utilities only, dark mode via tokens or `dark:` variants; `data-testid` on interactive controls.
- **Notice look**: amber notices use `rounded-xl bg-accent-soft border border-accent/40` with `text-accent` (report referral banner, upload error box).
- **Shared layout classes**: pages take their shell from `lib/site.ts` instead of repeating padding.
- **Pure-module pattern (lib/ingredientMap.ts, lib/recommend.ts, lib/contract.ts)**: `as const` tuples plus derived union types, exhaustive `Record<Union, ...>` maps, untrusted input cleaned or rejected before use, fresh results, header comment citing FR/BR requirement IDs.
- **Server-service pattern (both routes)**: route file is a wrapper that builds the deps once per process and owns the abort timer; the service takes the input plus `startedAt` and a `deps` object and returns `{ status, body }`; a fixed error table keyed by code; a closed-union log line type with no user data; adapters never throw and return one of six fixed error kinds; a catch-all returns `internal_error`.
- **ProductImage fallback pattern**: `useState<string | null>` tracks the last failed `src`; on `onError` the state is set to that src so the same product's next render (e.g. after budget change) still tries its photo. The fallback SVG drawings are inline, one per `ProductStep`, styled with Tailwind brand classes.
- **Conventions to preserve**: one `*.test.ts` per `lib/` module, branch naming `feat/<ID>-slug`, copy consistent with the existing disclaimer wording; `lib/llm/` and server modules import only relative files (and `node:crypto`).

## Recommendations Conventions

- Logic that can be tested lives in `lib/`; pages and components stay thin, because there is no tool to test rendered markup.
- Modules in `lib/` import siblings with the `.ts` extension (`./catalogue.ts`), no React/Next. Client pages import via `@/lib/...`. Type-only imports use `import type`.
- Server-only code: `lib/llm/*`, `lib/analyzeService.ts`, `lib/analyzeUpload.ts`, `lib/analyzePrompt.ts`, `lib/analyzeSummary.ts`, `lib/recommendService.ts`, `lib/recommendWhy.ts`, `lib/recommendInput.ts`, `lib/readLimited.ts` and `app/api/`. No `server-only` package import is used; the boundary is enforced by a static test (`recommendSecurity.test.ts`, `isServerOnly` and client-component import-graph walk). `lib/contract.ts`, `lib/analyzeOutcome.ts` and `lib/qualityMessages.ts` are shared with the browser.
- Route handler style: both routes take a plain `Request` and return `Response.json(body, { status })`, with `try/finally` clearing the timer.
- Test conventions: `import { test } from 'node:test'`, `assert/strict`, plain `test()`, relative `.ts` imports, inline typed fixtures, shared fakes in `__tests__/recommendFakes.ts` and `__tests__/analyzeFakes.ts`, injected clock/timer/provider fakes for the services, a fake `FetchLike` for the adapters, `globalThis` mocks restored in `finally`.
