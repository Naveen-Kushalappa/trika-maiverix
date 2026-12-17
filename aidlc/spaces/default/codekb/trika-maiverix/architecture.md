# Architecture — trika-maiverix (Daily Face)

## Architecture Analysis

### System Overview

Single Next.js 16 (App Router) application deployed as one unit. No separate backend service. API routes in `app/api/` run as serverless functions (or Node.js handlers). The browser does significant pre-processing work (face detection, image resize) before the upload reaches the server.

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
    AnalyzeAPI["API Route\nPOST /api/analyze"]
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
    ReportPage -.-> Consent
    RecPage -.-> Consent
```

Text fallback: RootLayout wraps every page with SiteHeader and SiteFooter; header, footer and the homepage How it works steps all read their links/text from `lib/site.ts`. Landing `/` links to `/consent` ("Get started"), Consent leads to Guide, Guide to Upload (Guide and Upload sit behind `ConsentGuard`, which redirects to `/consent`). Upload page offers camera capture (`lib/cameraCapture`) or file choice, calls lib/faceCheck (lazy-loads MediaPipe from CDN) then lib/resizeImage, then POSTs to /api/analyze. UploadPage writes the JSON response to sessionStorage. The report page reads it, links to the recommendations page, which reads the same key, and links back to consent (dotted edges).

### Recommendations Wiring (recommendations-redesign scan, 2026-12-16)

SPEC §7 and §10 design: rules pick, AI explains. The page is built and runs on a mock; the rules exist but nothing calls them; the route and the LLM step are missing.

```mermaid
flowchart TD
    SS["sessionStorage df_analysis"]
    RecPage["RecommendationsPage"]
    Budget["BudgetSelector"]
    Card["ProductCard"]
    View["lib/recommendations.ts\nview logic"]
    Mock["lib/mockRecommend.ts\nfixed picks"]
    Data["data/catalogue.json\n44 products"]
    Cat["lib/catalogue.ts\ntypes, image_url optional"]
    Api["POST /api/recommend\n(NOT BUILT, B4)"]
    Rules["lib/recommend.ts\ncandidates, score, pickByStep"]
    Map["lib/ingredientMap.ts"]
    LLM["LLM why text\n(NOT BUILT)"]
    Guard["lib/explanationGuard.ts"]

    SS --> RecPage
    RecPage --> Budget
    RecPage --> Card
    RecPage --> View
    Budget --> View
    Card --> View
    RecPage --> Mock
    Mock --> Data
    View --> Cat
    RecPage -.-> Api
    Api -.-> Rules
    Api -.-> LLM
    LLM -.-> Guard
    Rules --> Map
    Rules --> Cat
    Map --> Cat
```

Text fallback: the page reads the analysis from sessionStorage, calls the mock with the analysis and the budget choice, groups the answer with `buildStepSections` and draws one `ProductCard` per product. Dotted edges are the planned path: the page posts to `/api/recommend`, which picks with `lib/recommend.ts`, asks the LLM for `why`, and checks it with the explanation guard.

Facts that shape a redesign:
- A product reaches `ProductCard` as the whole catalogue entry plus `why`. An `image_url` added to the catalogue therefore arrives at the card with no change to the mock or to the planned route.
- The page body is inside `CARD_CLASS` (`max-w-sm`, `sm:max-w-md`), one narrow column. `CARD_CLASS` is shared by consent, guide, upload and report and pinned by `layout.test.ts`; `PAGE_MAIN_CLASS` (`max-w-5xl`) is the existing wide shell.
- Images: `next/image` with local files in `public/` needs no configuration. Remote files need `images.remotePatterns` in `next.config.ts`, which has no `images` setting.
- Replacing the mock means changing one function, `getRecommendations`. `pickByStep` returns `outside_budget`; the page works out the same fact with `outOfTierLabel`.
- Catalogue ingredient strings are not all canonical IDs (`ceramide_np`, `peptide_complex`, `vitamin_e`), so rules compare through `toIngredientId`.
- SPEC §10 step 5 gives at most 5 products, within US-6 AC2's 3 to 6.
- There is no shared analysis type: `RecommendAnalysis` (mock), `AnalysisInput` (rules) and the report page's `Analysis` are three local versions.

### Recommend Route Integration Points (provider-recommend-api scan, 2026-12-16)

Verified at commit 765b18c; nothing of B4 exists yet.

- **Page seam**: `app/recommendations/page.tsx` imports `getRecommendations` and the `RecommendAnalysis` type from `@/lib/mockRecommend` and calls `getRecommendations(analysis, choice)` inside an effect. The call returns `{ products }`, matching SPEC §11 (catalogue entry plus `why`). Any rejection shows the error view with Try again; the page does not read HTTP statuses, so a real client wrapper must throw on non-ok.
- **Budget mapping**: `BudgetChoice` is `'all' | 'budget' | 'mid' | 'premium'` and the page passes it unchanged. The route takes `budget_tier?`; `'all'` means no tier. Call `candidates(analysis, catalogue)` without a tier and give `pickByStep` the tier, so it can fall back and flag `outside_budget`.
- **Rule inputs**: `AnalysisInput` needs a typed `skin_type`, `concerns[{type, severity}]` and typed `sensitivity_flags`; the stored `df_analysis` is loosely typed and can hold `skin_type: null` (written before the quality check), so the route validates and narrows first.
- **Route style precedent**: `app/api/analyze/route.ts` exports `POST(req: NextRequest)` and returns `Response.json(...)`; no error envelope, no try/catch, no validation, no tests.
- **Config constraints**: `cacheComponents: true` in `next.config.ts`; a POST route handler is request-time code, reads its body inside the handler and stays out of the cache. Alias `@/*` for `app/` code; `lib/` modules import siblings with `.ts` extensions so `node:test` can load them.
- **Secrets**: no `process.env` use anywhere yet. `.env.local` (gitignored, untracked) holds two variables, both `NEXT_PUBLIC_`-prefixed (`NEXT_PUBLIC_GROQ_API_KEY`, `NEXT_PUBLIC_GEMINI_API_KEY`), which would be inlined into any client bundle that references them; SPEC §12 and T8 require server-only keys.
- **Dependencies**: no LLM SDK, no zod; Node global `fetch` is available server-side.

### Data Flow

1. User lands on /upload/guide — static instructions, including the sentence "Your photo is used only for analysis and is not stored after this session." (`app/upload/guide/page.tsx:42-44`).
2. User picks a file or opens the camera; both paths end in `handleFile` (`app/upload/page.tsx:36`), which validates size (≤10 MB) and creates a local object URL for preview.
3. On submit (`handleSubmit`): `checkFace` (MediaPipe, lazy import) validates face count. If ok: `resizeImage` scales to 1024 px max.
4. `fetch POST /api/analyze` with `multipart/form-data` containing the resized JPEG blob.
5. API route returns JSON matching the section 8 contract. Response stored in `sessionStorage['df_analysis']` (`app/upload/page.tsx:206`); a browser-side result, when there is one, goes to `df_skin_analysis` (line 208).
6. If `photo_quality.usable` is true, router pushes to /report.
7. /report reads both keys and renders skin type, concerns, severity badges, sensitivity flags, disclaimer and an optional dermatologist banner. With no `df_analysis` it shows "No analysis found".
8. "See product recommendations" leads to /recommendations, which reads `df_analysis` again and requests products for the chosen budget.

### Key Design Decisions

| Decision | Rationale |
|---|---|
| Client-side face check before upload | Saves server round-trip for obviously bad photos; lighter FaceDetector chosen over FaceLandmarker |
| Client-side resize (OffscreenCanvas) | Reduces upload payload; works in modern mobile browsers |
| sessionStorage for analysis hand-off | Stateless by default; avoids URL length limits and server state |
| MediaPipe lazy-imported on submit | Avoids bundling ~8 MB WASM at build time |
| API route stub with `?fail=quality` | Allows full flow to run before real vision AI is integrated |
| Singleton MediaPipe detector | Acceptable for single-user browser context; ponytail comment marks it |
| Recommendations page on a typed mock | Page ships before B4 exists; swapping one function connects the real route |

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
- Newer components use the tokens (`text-muted`, `bg-surface`, `border-surface-border`, `bg-brand-soft`, `text-accent`). The recommendations page, parts of the report page, `ContentPage` and the privacy page still use zinc or red classes.
- Routes and links: `/` -> `/consent` -> `/upload/guide` -> `/upload` -> `/report` -> `/recommendations`; internal links use `next/link` with absolute paths.
- Next 16 `cacheComponents: true` (and `partialPrefetching`): `Copyright.tsx` uses `'use cache'` + `cacheLife('days')` and is wrapped in `Suspense` so the `new Date()` year read is allowed at prerender; new server pages should avoid request-time/dynamic reads outside such a pattern.

### Header, Footer and Homepage Wiring

- Header/footer links are data in `lib/site.ts` (`NAV_LINKS`, `FOOTER_LINKS`, each `{label, href, testId, button?}`), rendered by `SiteHeader`/`SiteFooter` with `next/link`. Homepage steps come from `HOW_IT_WORKS_STEPS` (`{title, text}`) rendered by `HowItWorks` as an `<ol>` in `section#how-it-works`.
- Tests (`__tests__/site.test.ts`, node:test) pin the link lists and search page and layout source text.

### Layout and Spacing Structure

The responsive-spacing work replaced per-page padding with shared classes in `lib/site.ts`: `CONTAINER_CLASS` (header, footer), `PAGE_MAIN_CLASS` (home, content pages), `CARD_MAIN_CLASS` plus `CARD_CLASS` (consent, guide, upload, report, recommendations). All share `max-w-5xl px-4`, so edges line up. Only the layout wrapper uses `flex-1`. `layout.test.ts` pins these rules for every page except recommendations.

Text fallback: header, stretching content wrapper and footer stack in a full-height column; every page's `<main>` uses one of two shared shells, and card pages place one narrow card inside it.

### Content Pages (footer-menu-steps)

`/faq`, `/about`, `/terms`, `/disclaimer`, `/privacy` are thin server pages rendering `ContentPage` with data from `lib/pages.ts` (`PAGES`); each exports `metadata` titled `<Name> | DailyFace`. Privacy adds one child paragraph with a `Link` to `/consent`.

### Improvement Opportunities

- Replace sessionStorage hand-off with URL param or server-side session for resilience to direct navigation.
- Add CDN fallback or local copy of MediaPipe WASM for offline/poor-network scenarios; pin the `@latest` CDN URL.
- Add zod validation of API response in the client (task A1) and one shared analysis type.
- Move the `df_analysis` write after the `usable` check so unusable photos do not persist analysis data.
- Use `needsDermatologistBanner` on the report page as well, so both pages follow the same safety rule.

## Interaction Diagrams

### Recommendations Page (current, on the mock)

```mermaid
sequenceDiagram
    participant U as User
    participant RP as ReportPage
    participant RC as RecommendationsPage
    participant SS as sessionStorage
    participant M as lib/mockRecommend
    participant V as lib/recommendations

    U->>RP: See product recommendations
    RP->>RC: navigate to /recommendations
    RC->>SS: getItem df_analysis
    alt no analysis
        RC->>U: No analysis found, link to /consent
    else analysis found
        RC->>V: needsDermatologistBanner(analysis)
        RC->>M: getRecommendations(analysis, choice)
        alt request fails
            RC->>U: error text and Try again
        else products returned
            M-->>RC: products with why
            RC->>V: buildStepSections(products)
            RC->>U: cards grouped by step
        end
        U->>RC: picks another budget
        RC->>M: getRecommendations(analysis, new choice)
    end
```

Text fallback: the report page links to the recommendations page, which reads the analysis from sessionStorage. Without one it offers a link to start over. With one it shows the banner if needed, asks the mock for products, and shows cards by step, or an error with a retry button. Picking another budget repeats the request; a late answer to an older choice is ignored.

### Recommendation Flow (target, SPEC §10; route and LLM not yet implemented)

```mermaid
sequenceDiagram
    participant RC as RecommendationsPage
    participant API as /api/recommend (B4, planned)
    participant R as lib/recommend
    participant I as lib/ingredientMap
    participant L as LLM
    participant G as guardExplanation

    RC->>API: POST analysis and optional budget_tier
    API->>R: candidates(analysis, catalogue)
    R->>I: avoid(concerns, flags), toIngredientId
    I-->>R: avoided ingredient IDs
    API->>R: pickByStep(candidates, analysis, budgetTier)
    R->>I: lookFor(concerns)
    R-->>API: one pick per step, treatment 1 to 2
    API->>L: chosen products and analysis, why text only
    L-->>API: why per product
    API->>G: check why against own ingredients
    G-->>API: ok or fallback text
    API-->>RC: products with why
```

Text fallback: the page posts the analysis and tier; the server filters by skin type and avoid list, then picks the best product per step, preferring the chosen tier and flagging others `outside_budget`; the LLM writes `why` for those products only; the guard checks it; the page shows cards grouped by step.

Provider fallback for the LLM step (B4 design target, not yet built; `L` above is this chain):

```mermaid
flowchart LR
    Route["/api/recommend"] --> Gem["Gemini (primary)"]
    Gem -->|error or timeout| Groq["Groq (fallback)"]
    Groq -->|error or timeout| Fixed["fixed why text"]
    Gem -->|why text| Guard["guardExplanation"]
    Groq -->|why text| Guard
    Guard -->|mentions other ingredients| Fixed
    Guard -->|ok| Out["products with why"]
    Fixed --> Out
```

Text fallback: the route asks Gemini first, then Groq if Gemini fails or is slow, then uses fixed text if both fail; every generated sentence passes `guardExplanation`, and a failed check also falls back to fixed text.

### Photo Upload and Analysis Flow

Prior prose; consent is now enforced by `ConsentGuard` before this flow starts.

```mermaid
sequenceDiagram
    participant U as User
    participant UP as UploadPage
    participant FC as lib/faceCheck
    participant CDN as MediaPipe CDN
    participant RI as lib/resizeImage
    participant API as /api/analyze
    participant SS as sessionStorage
    participant RP as ReportPage

    U->>UP: selects file or opens camera
    UP->>UP: handleFile, validate size ≤10 MB
    UP->>FC: checkFace(file) [lazy import]
    FC->>CDN: load WASM + TFLite model (first call)
    CDN-->>FC: model ready
    FC-->>UP: {ok: true} or {ok: false, reason}
    alt face check fails
        UP->>U: show FACE_CHECK_MESSAGES[reason]
    else face ok
        UP->>RI: resizeImage(file, 1024)
        RI-->>UP: Blob (JPEG ≤1024px)
        UP->>API: POST /api/analyze (multipart)
        API-->>UP: JSON (section 8 contract)
        UP->>SS: setItem('df_analysis', JSON)
        alt photo_quality.usable false
            UP->>U: show QUALITY_MESSAGES[reason]
        else usable
            UP->>RP: router.push('/report')
            RP->>SS: getItem('df_analysis')
            RP->>U: render skin report
        end
    end
```

Text fallback: User selects a file or opens the camera → UploadPage validates size → calls checkFace (lazy-loading MediaPipe from CDN on first call) → if face ok, resizes image → POSTs to /api/analyze → stores result in sessionStorage → navigates to /report which reads sessionStorage and renders the report. Any failure at face-check or quality-check shows an inline error with retry.
