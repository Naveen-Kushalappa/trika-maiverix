# Architecture — trika-maiverix (Daily Face)

## Architecture Analysis

> Staleness note (b1238a8): statements below that `/api/analyze` is a stub, and the upload, report and provider-layer details, predate PR #13 and PR #14. See `reverse-engineering-timestamp.md`.

### System Overview

Single Next.js 16 (App Router) application deployed as one unit. No separate backend service. API routes in `app/api/` run as serverless functions (or Node.js handlers). The browser does significant pre-processing work (face detection, skin-landmark read, image resize) before the upload reaches the server. Two routes exist: `POST /api/analyze` (still a stub) and `POST /api/recommend` (real, with a Gemini then Groq provider layer).

### Architectural Style

Monolithic Next.js App — single deployable, all pages and API routes co-located. Evidence: single `package.json`, single `next.config.ts`, API routes under `app/api/`.

### Component Relationships

```mermaid
flowchart TD
    Browser["Browser (Client)"]
    Layout["RootLayout\n(SiteHeader + SiteFooter)"]
    Landing["LandingPage /\n(hero + How it works)"]
    SiteCfg["lib/site.ts\nNAV/FOOTER links, steps, layout classes"]
    Consent["ConsentPage\n/consent"]
    GuidePage["GuidePage\n/upload/guide"]
    UploadPage["UploadPage\n/upload"]
    ReportPage["ReportPage\n/report"]
    RecPage["RecommendationsPage\n/recommendations"]
    AnalyzeAPI["API Route\nPOST /api/analyze (stub)"]
    RecommendAPI["API Route\nPOST /api/recommend"]
    Providers["lib/llm/\nGemini, Groq, budget, config"]
    CameraCapture["lib/cameraCapture"]
    FaceCheck["lib/faceCheck\n(MediaPipe)"]
    ResizeImage["lib/resizeImage\n(OffscreenCanvas)"]
    QualityMessages["lib/qualityMessages\n(error strings)"]
    SessionStorage["sessionStorage\ndf_analysis, df_skin_analysis"]
    ExternalCDN["External CDN/GCS\nMediaPipe WASM + models"]

    Browser --> Landing
    Layout --> SiteCfg
    Landing --> SiteCfg
    Layout --> Landing
    Layout --> Consent
    Landing --> Consent
    Consent --> GuidePage
    GuidePage --> UploadPage
    UploadPage --> CameraCapture
    UploadPage --> FaceCheck
    UploadPage --> ResizeImage
    UploadPage --> QualityMessages
    FaceCheck --> ExternalCDN
    UploadPage --> AnalyzeAPI
    UploadPage --> SessionStorage
    SessionStorage --> ReportPage
    SessionStorage --> RecPage
    ReportPage --> RecPage
    RecPage --> RecommendAPI
    RecommendAPI --> Providers
    ReportPage -.-> Consent
    RecPage -.-> Consent
```

Text fallback: RootLayout wraps every page with SiteHeader and SiteFooter; header, footer and the homepage How it works steps all read their links/text from `lib/site.ts`. Landing `/` links to `/consent` ("Get started"), Consent leads to Guide, Guide to Upload (Guide and Upload sit behind `ConsentGuard`, which redirects to `/consent`). Upload page offers camera capture (`lib/cameraCapture`) or file choice, calls lib/faceCheck (lazy-loads MediaPipe from CDN), then lib/resizeImage, then POSTs to /api/analyze. UploadPage writes the JSON response to sessionStorage. The report page reads it, links to the recommendations page, which reads the same key and posts it to /api/recommend; that route uses the provider layer (the analyze stub uses none). Dotted edges go back to consent.

### Analyze Endpoint Integration Points (real-analyze-endpoint scan, 2026-12-17)

Verified at commit a80ea8f. Nothing of A1, A3, A4 or A5 exists yet.

- **Stub**: `app/api/analyze/route.ts:28-34` returns a hardcoded §8 object plus `summary` after an 800 ms sleep; `?fail=quality` returns the `too_dark` failure. No body read, no error envelope, no try/catch, no test.
- **Request shape**: the upload page sends `FormData` with one field `front` (resized JPEG, file name `front.jpg`; `app/upload/page.tsx:199-203`). `left` and `right` are never sent.
- **Client order**: consent check, `checkFace` (browser, US-3 AC1), `analyzeSkinFromFile` (browser, optional, writes `df_skin_analysis`), `resizeImage` (1024 px, JPEG 0.92), `clearConsent`, `fetch`.
- **Client failure handling today**: `!res.ok` throws into one generic message; the error body is never parsed; `df_analysis` is stored unvalidated before the `usable` check (`:206` vs `:210`); `usable=false` shows `QUALITY_MESSAGES[reason]` in the generic error panel whose "Try again" keeps the same photo. Because `clearConsent` runs before the fetch, retrying after any API error finds no consent and redirects to `/consent`.
- **Provider layer reuse**: `readLlmConfig`, `createBudget`, the fixed error kinds, `LlmProvider`, `FetchLike`, the two adapters, and the `recommendService.ts` patterns (deps injection, `callProvider` with abort and injected timer, `budget.tryTake()` just before each call, closed-union log lines, fixed error table, 500 catch-all). What is missing: image input in `ProviderRequest` and both adapters, a temperature field (both adapters hard-code 0.2), analyze-sized deadlines (recommend uses 4500 ms total, Gemini 2500, Groq 1500), a binary body reader (`readLimited` is text-only, 32 KB), and a contract validator.
- **Contract validation**: no `lib/contract.ts`, no `mocks/`, no zod in `package.json` (zod 4.6.7 sits in `node_modules` only as a dev-only transitive dependency of `eslint-plugin-react-hooks`). `lib/recommendInput.ts` already holds `ZONE_CODES` and a lenient cleaner for the §8 shape that drops unknown values; it is not a strict validator.
- **Two analysis shapes**: `df_analysis` (SPEC §8 + summary) and `df_skin_analysis` (`lib/faceCheck.ts` `SkinAnalysis`: skin colour and per-feature `present/severity/zones`, keys `pores` and `swellness`, no §8 fields). Only the report page reads the second; the recommend flow never sees it.
- **Provider unknowns**: SPEC §16 vision provider and retention terms are open; the default Groq model may not accept images.
- **Test and security constraints**: `recommendSecurity.test.ts` enforces server-only keys and a client-reach rule through static lists (`NEW_MODULES`, `isServerOnly`); `llmProviders.test.ts` pins both adapters' exact request bodies; route handlers and pages are untested, so decision logic belongs in `lib/`.

### Recommendations Wiring (delivered by B4; refreshed 2026-12-17)

SPEC §7 and §10 design: rules pick, AI explains. The page posts the stored analysis and the budget choice to `POST /api/recommend`; the route cleans the body (`lib/recommendInput.ts`), picks with `lib/recommend.ts`, asks Gemini then Groq for the `why` sentences inside one 4.5 s deadline, checks them with the explanation guard, and falls back to template sentences. The earlier mock (`lib/mockRecommend.ts`) no longer exists.

```mermaid
flowchart TD
    SS["sessionStorage df_analysis"]
    RecPage["RecommendationsPage"]
    Client["lib/recommendClient.ts\nfetch wrapper, RecommendError"]
    Route["app/api/recommend/route.ts"]
    Service["lib/recommendService.ts\nhandleRecommend"]
    Input["lib/recommendInput.ts\nclean body"]
    Rules["lib/recommend.ts\ncandidates, score, pickByStep"]
    Why["lib/recommendWhy.ts\nprompt, parse, template"]
    LLM["lib/llm/\nGemini then Groq"]
    Guard["lib/explanationGuard.ts"]
    Data["data/catalogue.json"]

    SS --> RecPage
    RecPage --> Client
    Client --> Route
    Route --> Service
    Service --> Input
    Service --> Rules
    Service --> Why
    Service --> LLM
    Why --> Guard
    Rules --> Data
```

Text fallback: page -> client wrapper -> route -> service; the service validates, picks products with pure code, asks the providers in order for sentences about those products only, checks them, and answers with products plus `why`.

Facts that shape a redesign (from the earlier scan, still accurate unless noted):
- A product reaches `ProductCard` as the whole catalogue entry plus `why`, so an `image_url` in the catalogue arrives at the card unchanged (`app/_components/ProductImage.tsx` now exists; not re-read this run).
- The page body is inside `CARD_CLASS` (`max-w-sm`, `sm:max-w-md`), one narrow column, shared by consent, guide, upload and report and pinned by `layout.test.ts`.
- Images: `next/image` with local files in `public/` needs no configuration; remote files need `images.remotePatterns`.
- Catalogue ingredient strings are not all canonical IDs, so rules compare through `toIngredientId`.
- SPEC §10 step 5 gives at most 5 products, within US-6 AC2's 3 to 6.
- There is no shared analysis type: the report page's `Analysis`, `RecommendAnalysis` (now in `lib/recommendations.ts`), `AnalysisInput` (rules) and `CleanAnalysis` (`lib/recommendInput.ts`) are separate versions.

### Recommend Route Integration Points (provider-recommend-api scan, 2026-12-16, historical)

Written at commit 765b18c, before B4; kept as prior prose. The seams it named were implemented: `getRecommendations` now lives in `lib/recommendClient.ts` and throws `RecommendError` on a non-ok answer; `'all'` maps to an absent `budget_tier`; the route validates and narrows the analysis first (a quality-fail object is rejected as `invalid_analysis`); `cacheComponents: true` does not affect the POST handler. The note about `.env.local` holding `NEXT_PUBLIC_`-prefixed keys is no longer verified: `.env.example` now documents seven server-only names and `recommendSecurity.test.ts` bans `NEXT_PUBLIC_*KEY|SECRET|TOKEN` in `app/` and `lib/`. `.env.local` was not opened this run.

### Data Flow

1. User lands on /upload/guide — static instructions, including the sentence "Your photo is used only for analysis and is not stored after this session." (`app/upload/guide/page.tsx:42-44`).
2. User picks a file or opens the camera; both paths end in `handleFile` (`app/upload/page.tsx:90`), which validates size (≤10 MB) and creates a local object URL for preview.
3. On submit (`handleSubmit`, `:153`): `checkFace` (MediaPipe, lazy import) validates face count; `analyzeSkinFromFile` runs the landmark read (non-fatal); `resizeImage` scales to 1024 px max.
4. `fetch POST /api/analyze` with `multipart/form-data` containing the resized JPEG blob as `front`; consent is cleared just before.
5. API route returns JSON matching the section 8 contract (stub today). The upload page stores the response in `sessionStorage['df_analysis']` (`:206`) before checking quality; a browser-side result, when there is one, goes to `df_skin_analysis` (`:208`).
6. If `photo_quality.usable` is true, router pushes to /report; otherwise an inline error shows the reason message.
7. /report reads both keys and renders skin type, concerns, severity badges, sensitivity flags, summary, disclaimer and an optional dermatologist banner (`referral_flag` only). With no `df_analysis` it shows "No analysis found".
8. "See product recommendations" leads to /recommendations, which reads `df_analysis` again and requests products for the chosen budget from `/api/recommend`.

### Key Design Decisions

| Decision | Rationale |
|---|---|
| Client-side face check before upload | Saves server round-trip for obviously bad photos; lighter FaceDetector chosen over FaceLandmarker |
| Client-side resize (OffscreenCanvas) | Reduces upload payload; works in modern mobile browsers |
| sessionStorage for analysis hand-off | Stateless by default; avoids URL length limits and server state |
| MediaPipe lazy-imported on submit | Avoids bundling ~8 MB WASM at build time |
| API route stub with `?fail=quality` | Allows full flow to run before real vision AI is integrated |
| Singleton MediaPipe detector | Acceptable for single-user browser context; ponytail comment marks it |
| Provider layer on plain `fetch`, fixed error kinds, injected deps | No SDK dependency (SPEC §15); adapters never throw or leak raw error text; tests need no key or network |
| One service instance per process (`createRecommendDeps` in the route module) | Keeps the daily cap and cache across calls; in-memory only, best effort on serverless |

### Consent Hook Points (historical, from photo-consent-page; since implemented)

Consent now exists (`/consent`, `ConsentGuard`, `lib/consent.ts`, `sessionStorage['df_consent']`); the list below is the earlier pre-implementation analysis, written at commit dde73a9 and retained as prior prose:

- New `app/consent/page.tsx`: client component in the existing Tailwind, `max-w-sm` layout style (as `app/upload/guide/page.tsx`), `data-testid` on controls, dark-mode `dark:` pairs on buttons.
- A consent flag in `sessionStorage`, matching the `df_analysis` pattern. `sessionStorage` is browser-only, so the check must be in a client component or effect, never a server component.
- Guard in `app/upload/guide/page.tsx` (a server component with no client logic today) and in `app/upload/page.tsx`, the real capture and upload boundary: `handleOpenCamera` (`getUserMedia` is itself a capture of personal data), the file chooser, and `handleSubmit`.
- Entry links to re-point at `/consent`: landing CTA (`app/page.tsx`), guide "Back" link (to `/`), and report "Start over" / "Analyse another photo" links.
- Server side: `/api/analyze` has no consent check, so consent would be client-side only; a server-side record or header would need a new contract.

### Layout and Styling Conventions

- `app/layout.tsx` is the only shell: Plus Jakarta Sans and Geist Mono (`next/font/google`) as CSS variables on `<html>`, `body.min-h-full.flex.flex-col`, then SiteHeader, one `flex-1` content div, SiteFooter. Each page supplies its own `<main>`.
- Styling: Tailwind v4 utilities only. Brand tokens live in `app/globals.css` (values in `component-inventory.md`, GlobalStyles) and change by themselves in dark mode through `prefers-color-scheme`.
- Newer components use the tokens (`text-muted`, `bg-surface`, `border-surface-border`, `bg-brand-soft`, `text-accent`). `ContentPage` and the privacy page moved to the tokens in PR #14 (`text-foreground`, `text-foreground/80`, `text-muted`).
- Routes and links: `/` -> `/consent` -> `/upload/guide` -> `/upload` -> `/report` -> `/recommendations`; internal links use `next/link` with absolute paths.
- Next 16 `cacheComponents: true` (and `partialPrefetching`): `Copyright.tsx` uses `'use cache'` + `cacheLife('days')` and is wrapped in `Suspense` so the `new Date()` year read is allowed at prerender; new server pages should avoid request-time/dynamic reads outside such a pattern.

### Header, Footer and Homepage Wiring

- Header/footer links are data in `lib/site.ts` (`NAV_LINKS`, `FOOTER_LINKS`, each `{label, href, testId, button?}`), rendered by `SiteHeader`/`SiteFooter` with `next/link`. Homepage steps come from `HOW_IT_WORKS_STEPS` (`{title, text}`) rendered by `HowItWorks` as an `<ol>` in `section#how-it-works`.
- Tests (`__tests__/site.test.ts`, node:test) pin the link lists and search page and layout source text.

### Layout and Spacing Structure

The responsive-spacing work replaced per-page padding with shared classes in `lib/site.ts`: `CONTAINER_CLASS` (header, footer), `PAGE_MAIN_CLASS` (home, content pages), `CARD_MAIN_CLASS` plus `CARD_CLASS` (consent, guide, upload, report, recommendations). All share `max-w-5xl px-4`, so edges line up. Only the layout wrapper uses `flex-1`. `layout.test.ts` pins these rules for every page except recommendations.

Text fallback: header, stretching content wrapper and footer stack in a full-height column; every page's `<main>` uses one of two shared shells, and card pages place one narrow card inside it.

### Content Pages (footer-menu-steps; re-verified at b1238a8)

`/faq`, `/about`, `/terms`, `/disclaimer`, `/privacy` are thin server pages rendering `ContentPage` with data from `lib/pages.ts` (`PAGES`); each exports `metadata` titled `<Name> | DailyFace`. Privacy adds one child paragraph with a `Link` to `/consent`.

```mermaid
flowchart LR
    Consent["lib/consent.ts\nCONSENT_NOTICE"]
    Site["lib/site.ts\nCOPYRIGHT_OWNER, DISCLAIMER"]
    Pages["lib/pages.ts\nPAGES"]
    Routes["app/about, app/privacy\nand three more pages"]
    Shell["ContentPage"]
    Consent --> Pages
    Site --> Pages
    Pages --> Routes
    Routes --> Shell
```

Text fallback: shared sentences from `lib/consent.ts` and `lib/site.ts` feed the page text in `lib/pages.ts`; each route passes its entry to `ContentPage`, which renders it.

Limits of the content shape:
- A section is `{ heading: string; body: string[] }`. `ContentPage` renders `title` as the h1, `intro` as one paragraph, `heading` as an h2 and each `body` string as its own `<p>`. Strings are plain text: markup or Markdown in them would show literally.
- No bulleted list: several `body` strings become separate paragraphs.
- No inline link: the only extension point is `children`, shown after all sections.
- Supporting either means changing `PageSection` and `ContentPage`, which all five pages share.

### Improvement Opportunities

- Replace sessionStorage hand-off with URL param or server-side session for resilience to direct navigation.
- Add CDN fallback or local copy of MediaPipe WASM for offline/poor-network scenarios; pin the `@latest` CDN URL.
- Add a shared contract module with validation of the analyze response (task A1) and one shared analysis type.
- Move the `df_analysis` write after the `usable` check so unusable photos do not persist analysis data.
- Keep consent through a failed upload (clear it only after a successful analysis) so a retry does not bounce the user to `/consent`.
- Use `needsDermatologistBanner` on the report page as well, so both pages follow the same safety rule.

## Interaction Diagrams

### Photo Upload and Analysis Flow (current, with the stub)

Consent is enforced by `ConsentGuard` before this flow starts; line numbers are in `app/upload/page.tsx`.

```mermaid
sequenceDiagram
    participant U as User
    participant UP as UploadPage
    participant FC as lib/faceCheck
    participant RI as lib/resizeImage
    participant API as /api/analyze (stub)
    participant SS as sessionStorage
    participant RP as ReportPage

    U->>UP: selects file or opens camera
    UP->>UP: handleFile, validate size 10 MB or less
    U->>UP: Analyse my skin
    UP->>FC: checkFace(file) [lazy import]
    FC-->>UP: ok or reason no_face, multiple_faces
    alt face check fails
        UP->>U: show FACE_CHECK_MESSAGES[reason]
    else face ok
        UP->>FC: analyzeSkinFromFile(file) [non-fatal]
        UP->>RI: resizeImage(file, 1024)
        RI-->>UP: JPEG blob
        UP->>UP: clearConsent(sessionStorage)
        UP->>API: POST multipart field front
        alt response not ok or network error
            UP->>U: generic "Something went wrong" (error body ignored)
        else response ok
            API-->>UP: JSON (section 8 + summary)
            UP->>SS: setItem df_analysis (before the usable check)
            alt photo_quality.usable false
                UP->>U: QUALITY_MESSAGES[reason] in the error panel
            else usable
                UP->>RP: router.push('/report')
                RP->>SS: getItem df_analysis
                RP->>U: render skin report
            end
        end
    end
```

Text fallback: the user picks a photo and submits; the page checks faces in the browser, reads skin landmarks, resizes to 1024 px, clears consent and posts the JPEG as `front`. A failed request shows one generic message. A successful answer is saved first, then an unusable photo shows its reason message, and a usable one opens the report. A retry after any error redirects to `/consent` because consent was already cleared.

### Recommendations Page (current, real route)

```mermaid
sequenceDiagram
    participant U as User
    participant RC as RecommendationsPage
    participant SS as sessionStorage
    participant CL as lib/recommendClient
    participant API as /api/recommend
    participant V as lib/recommendations

    U->>RC: opens /recommendations
    RC->>SS: getItem df_analysis
    alt no analysis
        RC->>U: No analysis found, link to /consent
    else analysis found
        RC->>V: needsDermatologistBanner(analysis)
        RC->>CL: getRecommendations(analysis, choice)
        CL->>API: POST analysis and budget_tier
        alt request fails
            API-->>CL: error envelope or network failure
            CL-->>RC: RecommendError (status, code)
            RC->>U: error text and Try again
        else products returned
            API-->>CL: products with why
            RC->>V: buildStepSections(products)
            RC->>U: cards grouped by step
        end
        U->>RC: picks another budget
        RC->>CL: getRecommendations(analysis, new choice)
    end
```

Text fallback: the page reads the analysis, shows the banner if needed, asks the route (through the client wrapper) for products, and shows cards by step, or an error with a retry. A late answer to an older choice is ignored.

### Recommendation Service Flow (delivered, B4)

```mermaid
sequenceDiagram
    participant API as /api/recommend route
    participant S as handleRecommend
    participant I as recommendInput
    participant R as lib/recommend
    participant C as cache and budget
    participant G as Gemini
    participant Q as Groq
    participant W as recommendWhy and guard

    API->>S: body (readLimited, 32 KB) and startedAt
    S->>I: parse and clean body
    I-->>S: analysis, budgetTier or error code
    S->>R: candidates, pickByStep
    S->>C: cache lookup, kill switch, daily cap
    alt hit or disabled or capped
        S-->>API: cache or template sentences
    else call providers
        S->>G: generateJson (limit 2500 ms)
        alt Gemini fails or answer unusable
            S->>Q: generateJson (limit 1500 ms, needs 500 ms left)
        end
        S->>W: read answer, guard each sentence
        S-->>API: products with why, template for any gap
    end
```

Text fallback: the route reads the body with a size limit; the service cleans it, picks products with pure code, serves from the cache or template if the cache hits, the kill switch is on or the cap is spent, otherwise asks Gemini then Groq within one 4.5 s deadline, keeps only valid sentences and fills gaps with templates. Provider failures never fail the request.

### Planned Analyze Flow (target per SPEC §8, §11; NOT BUILT)

```mermaid
sequenceDiagram
    participant UP as UploadPage
    participant API as /api/analyze (A3)
    participant V as contract validator (A1)
    participant P as vision provider (open decision)

    UP->>API: POST multipart front
    API->>API: parse and size-check the photo
    API->>P: JSON-only prompt, temperature 0, image
    P-->>API: JSON text
    API->>V: validate against section 8
    alt invalid
        API->>P: retry once
    end
    alt still invalid or provider failed
        API-->>UP: error envelope code and message
    else valid
        API->>P: summary from the structured result only (A4)
        API-->>UP: section 8 JSON plus summary
    end
```

Text fallback: the route parses the photo, asks a vision model for contract JSON at temperature 0, validates it, retries once on invalid output, then either returns a friendly error envelope or the validated result with a 2 to 4 sentence summary. Whether the summary is a second call or the same call is not fixed by SPEC or PLAN.
