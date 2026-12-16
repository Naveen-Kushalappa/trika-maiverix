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
    SiteCfg["lib/site.ts\nNAV/FOOTER links, steps"]
    Consent["ConsentPage\n/consent"]
    GuidePage["GuidePage\n/upload/guide"]
    UploadPage["UploadPage\n/upload"]
    ReportPage["ReportPage\n/report"]
    AnalyzeAPI["API Route\nPOST /api/analyze"]
    CameraCapture["lib/cameraCapture"]
    FaceCheck["lib/faceCheck\n(MediaPipe FaceDetector)"]
    ResizeImage["lib/resizeImage\n(OffscreenCanvas)"]
    QualityMessages["lib/qualityMessages\n(error strings)"]
    SessionStorage["sessionStorage\ndf_analysis key"]
    ExternalCDN["External CDN/GCS\nMediaPipe WASM + TFLite"]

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
    ReportPage -.-> GuidePage
```

Text fallback: RootLayout wraps every page with SiteHeader and SiteFooter; header, footer and the homepage How it works steps all read their links/text from `lib/site.ts`. Landing `/` links to `/consent` ("Get started"), Consent leads to Guide, Guide to Upload (Guide and Upload sit behind `ConsentGuard`, which redirects to `/consent`). Upload page offers camera capture (`lib/cameraCapture`) or file choice, calls lib/faceCheck (lazy-loads MediaPipe from CDN) then lib/resizeImage, then POSTs to /api/analyze. The JSON response is written to sessionStorage by UploadPage. Report page reads sessionStorage to render and links back to the guide page (dotted edges: navigation links with no gate).

### Recommendation Core (lib/, pure, no I/O)

```mermaid
flowchart LR
    Cat["lib/catalogue.ts\nvocabularies, CatalogueProduct, tierForPrice"]
    IM["lib/ingredientMap.ts\nIDs, toIngredientId, LOOK_FOR, AVOID, lookFor, avoid"]
    Data["data/catalogue.json\n44 products"]
    B3["B3 (planned): candidates, score, pickByStep"]
    Con["SPEC section 8 analysis\n(no lib/contract.ts yet)"]
    IM --> Cat
    B3 --> IM
    B3 --> Cat
    B3 -.reads.-> Data
    B3 -.input.-> Con
```

Text fallback: `lib/ingredientMap.ts` imports only `lib/catalogue.ts`. The planned B3 module imports both, takes catalogue products (from `data/catalogue.json`, a bare JSON array, no loader exists) and the section 8 analysis (no shared type yet), and returns products per step. All of it is pure TypeScript with no React or Next imports; `/api/recommend` (B4) is the only planned caller.

### Data Flow

1. User lands on /upload/guide — static instructions, including the sentence "Your photo is used only for analysis and is not stored after this session." (`app/upload/guide/page.tsx:42-44`).
2. User picks a file or opens the camera; both paths end in `handleFile` (`app/upload/page.tsx:36`), which validates size (≤10 MB) and creates a local object URL for preview.
3. On submit (`handleSubmit`, line 97): `checkFace` (MediaPipe, lazy import) validates face count. If ok: `resizeImage` scales to 1024 px max.
4. `fetch POST /api/analyze` with `multipart/form-data` containing the resized JPEG blob.
5. API route returns JSON matching the section 8 contract. Response stored in `sessionStorage['df_analysis']` (`app/upload/page.tsx:134`), written before the `usable` check, so unusable-photo results persist too.
6. If `photo_quality.usable` is true, router pushes to /report.
7. /report reads `df_analysis` (`app/report/page.tsx:27`) and renders skin type, concerns, severity badges, sensitivity flags, disclaimer (lines 108-110), and optional dermatologist banner. With empty sessionStorage it shows "No analysis found" — the only guarded page.

### Key Design Decisions

| Decision | Rationale |
|---|---|
| Client-side face check before upload | Saves server round-trip for obviously bad photos; lighter FaceDetector chosen over FaceLandmarker |
| Client-side resize (OffscreenCanvas) | Reduces upload payload; works in modern mobile browsers |
| sessionStorage for analysis hand-off | Stateless by default; avoids URL length limits and server state |
| MediaPipe lazy-imported on submit | Avoids bundling ~8 MB WASM at build time |
| API route stub with `?fail=quality` | Allows full flow to run before real vision AI is integrated |
| Singleton MediaPipe detector | Acceptable for single-user browser context; ponytail comment marks it |

### Consent Hook Points (historical, from photo-consent-page; since implemented)

Written at commit dde73a9, before `lib/consent.ts` existed (the pure helper is there now; page wiring was not re-checked this run). At that time no consent logic existed. There is no gating between any pages. Natural hook points:
Consent now exists (`/consent`, `ConsentGuard`, `lib/consent.ts`, `sessionStorage['df_consent']`); the list below is the earlier pre-implementation analysis, retained as prior prose:

- New `app/consent/page.tsx`: client component in the existing Tailwind, `max-w-sm` layout style (as `app/upload/guide/page.tsx`), `data-testid` on controls, dark-mode `dark:` pairs on buttons.
- A consent flag in `sessionStorage`, matching the `df_analysis` pattern. `sessionStorage` is browser-only, so the check must be in a client component or effect, never a server component.
- Guard in `app/upload/guide/page.tsx` (a server component with no client logic today) and in `app/upload/page.tsx`, the real capture and upload boundary: `handleOpenCamera` (line 55; `getUserMedia` is itself a capture of personal data), the file chooser, and `handleSubmit` (line 97).
- Entry links to re-point at `/consent`: landing CTA (`app/page.tsx`), guide "Back" link (to `/`), and report "Start over" / "Analyse another photo" links (to `/upload/guide`), which bypass consent unless consent is remembered or gated.
- Server side: `/api/analyze` has no consent check, so consent would be client-side only; a server-side record or header would need a new contract.

### Layout and Styling Conventions (homepage intent, scan 2026-12-16)

- `app/layout.tsx` is the only shell: Geist + Geist_Mono (`next/font/google`) as CSS variables on `<html>`, `body.min-h-full.flex.flex-col`. No header/footer; each page supplies its own `<main className="flex flex-1 ...">`, so a header and footer added in the layout fit the flex-col body with `main` taking `flex-1`.
- Styling: Tailwind v4 utilities only; `globals.css` tokens `--background/--foreground` with `prefers-color-scheme` dark mode, plus `dark:` variants on components (zinc palette). `bg-foreground`/`text-background` map to the tokens (homepage CTA).
- Routes and links: `/` -> `/consent` -> `/upload/guide` -> `/upload` -> `/report`; internal links use `next/link` with absolute paths.
- Metadata and brand: layout metadata is default ("Create Next App"); in-UI brand appears once as "Daily Face" (report disclaimer), package name `dailyface`. No logo in `public/` (default create-next-app SVGs only) and default `app/favicon.ico`.
- Next 16 with `cacheComponents: true`: request-time/dynamic values (such as the current date for a copyright year) in server components need care; not verified against `node_modules/next/dist/docs/` in this scan.

### Header, Footer and Homepage Wiring (footer-menu-steps scan, 2026-12-16)

- Header/footer links are data in `lib/site.ts` (`NAV_LINKS`, `FOOTER_LINKS`, each `{label, href, testId}`), rendered by `SiteHeader`/`SiteFooter` with `next/link`. Homepage steps come from `HOW_IT_WORKS_STEPS` (strings) rendered as an `<ol>` in `section#how-it-works` of `app/page.tsx`; the nav "How it works" link targets `/#how-it-works`.
- Existing routes: `/`, `/consent`, `/upload/guide`, `/upload`, `/report`, `/api/analyze`. No `/faq`, `/privacy`, `/about`, `/terms`, `/disclaimer`; header "Privacy" currently goes to `/consent`.
- Static assets: `public/` has only create-next-app SVGs, unused by the homepage; no step images. Styling: Tailwind v4 utilities, zinc palette, `dark:` variants, `focus-visible` outline constant duplicated in header and footer.
- Next 16 `cacheComponents: true` (and `partialPrefetching`): `Copyright.tsx` uses `'use cache'` + `cacheLife('days')` and is wrapped in `Suspense` so the `new Date()` year read is allowed at prerender; new server pages should avoid request-time/dynamic reads outside such a pattern.
- Tests (`__tests__/site.test.ts`, node:test) pin the exact NAV/FOOTER link pairs and grep `app/page.tsx` and `app/layout.tsx` source.

### Recommendations Wiring (product-recommendations scan, 2026-12-16)

SPEC §7 and §10 design: rules pick, AI explains. Current code covers only the pure building blocks; the rest is the plug-in surface for this intent.

```mermaid
flowchart TD
    Report["ReportPage /report\n(reads df_analysis)"]
    RecPage["RecommendationsPage /recommendations\n(NOT BUILT, C3/C4)"]
    Api["POST /api/recommend\n(NOT BUILT, B4)"]
    Sel["candidates / score / pickByStep\n(NOT BUILT, B3 rest)"]
    Map["lib/ingredientMap\nlookFor, avoid, toIngredientId"]
    Cat["lib/catalogue\ntypes, tierForPrice"]
    Data["data/catalogue.json\n44 products"]
    LLM["LLM (why text only)\n(NOT BUILT)"]
    Guard["lib/explanationGuard\nguardExplanation"]
    SS["sessionStorage df_analysis"]

    SS --> Report
    Report -.link.-> RecPage
    SS --> RecPage
    RecPage -->|"analysis + budget_tier"| Api
    Api --> Sel
    Sel --> Map
    Sel --> Cat
    Sel --> Data
    Api --> LLM
    LLM --> Guard
    Guard --> Api
```

Text fallback: the (to be built) recommendations page reads `df_analysis` from sessionStorage and POSTs `{analysis, budget_tier}` to `/api/recommend`; the route filters the catalogue with `avoid`/`lookFor`/`tierForPrice`, picks per step, asks the LLM for `why` on the chosen products only, checks each with `guardExplanation`, and returns products with `why`. Boxes marked NOT BUILT do not exist in the repo.

Facts that shape the design:
- Catalogue ingredient strings (`data/catalogue.json`) are not all canonical IDs (`ceramide_np`, `peptide_complex`, `vitamin_e`, `chamomile_extract`), so comparisons with `AVOID`/`LOOK_FOR` need `toIngredientId` and `isIngredientId`.
- SPEC §10 step 5 (treatment 1 to 2, one each of the others) gives at most 5 products, within US-6 AC2's 3 to 6.
- The report page owns the only analysis consumer today; there is no shared analysis type, so the recommend route needs its own input validation (SPEC §11 error envelope).
- UI rules: Tailwind v4 classes only, `bg-brand`/`text-brand-foreground`/`bg-brand-soft` from `app/globals.css`, no inline `style`; page shells reuse `CARD_MAIN_CLASS`/`CARD_CLASS` or `PAGE_MAIN_CLASS` from `lib/site.ts` (pinned by `__tests__/layout.test.ts`).

### Improvement Opportunities

- Replace sessionStorage hand-off with URL param or server-side session for resilience to direct navigation.
- Add CDN fallback or local copy of MediaPipe WASM for offline/poor-network scenarios; pin the `@latest` CDN URL.
- Add zod validation of API response in the client (task A1).
- Move the `df_analysis` write after the `usable` check so unusable photos do not persist analysis data.

## Interaction Diagrams

### Recommendation Selection (planned, SPEC section 10 steps 1 to 5)

```mermaid
sequenceDiagram
    participant R as /api/recommend (B4, planned)
    participant M as B3 matching (planned)
    participant I as lib/ingredientMap
    participant C as catalogue products
    R->>M: analysis + budget_tier
    M->>I: lookFor(concerns), avoid(concerns, flags)
    I-->>M: sorted IngredientId lists
    M->>C: candidates by skin_type, avoid (via toIngredientId), tier
    M->>M: score by severity weight and key_ingredients
    M-->>R: top product per step (treatment 1 to 2)
```

Text fallback: the route passes the analysis and optional budget tier to the matching functions. They ask `lookFor` and `avoid` for ingredient IDs, filter catalogue products by skin type, avoid list (ingredient names normalised with `toIngredientId`) and tier, score the rest, and return the best product per step. Only those products go on to the LLM for explanations. Steps 1 to 2 exist today; B3 and B4 do not.

### Photo Upload and Analysis Flow (current, no consent)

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

Text fallback: User selects a file or opens the camera → UploadPage validates size → calls checkFace (lazy-loading MediaPipe from CDN on first call) → if face ok, resizes image → POSTs to /api/analyze → stores result in sessionStorage → navigates to /report which reads sessionStorage and renders the report. Any failure at face-check or quality-check shows an inline error with retry. No step checks consent.

### Recommendation Flow (target, SPEC §10; not yet implemented)

```mermaid
sequenceDiagram
    participant U as User
    participant RP as ReportPage
    participant RC as RecommendationsPage
    participant API as /api/recommend
    participant R as rules (lookFor, avoid, tierForPrice)
    participant L as LLM
    participant G as guardExplanation

    U->>RP: opens report
    RP->>RC: link to /recommendations (analysis in sessionStorage)
    U->>RC: picks budget tier (default all)
    RC->>API: POST {analysis, budget_tier?}
    API->>R: filter catalogue by skin type, avoid, tier; score; pick per step
    R-->>API: chosen products
    API->>L: chosen products + analysis, why text only
    L-->>API: why per product
    API->>G: check why against own ingredients
    G-->>API: ok or fallback text
    API-->>RC: products with why
    RC->>U: cards grouped by step
```

Text fallback: Report links to the recommendations page, the user picks a tier, the page posts the analysis and tier, the server selects products by rules, the LLM writes `why` for those products only, the guard checks it, and the page shows cards grouped by step.

### Layout and Spacing Structure (responsive-spacing scan, 2026-12-16)

Full class-level table: `inception/reverse-engineering/developer-scan.md` of intent 261216-responsive-spacing. Summary:

- Chain on every page: `html.h-full` > `body.min-h-full.flex.flex-col` > `SiteHeader` + `div.flex.flex-1.flex-col` (`app/layout.tsx:29-31`) + `SiteFooter`. The layout div adds no padding and is not a `<main>`; every page supplies one `<main>`. No nested `<main>`.
- `flex-1` appears at three levels (layout div, page outer div, `main`) on home and ContentPage pages, so short pages stretch to full viewport height.
- Two page families: (a) home and `ContentPage` use outer `div.bg-zinc-50` + inner `main.bg-white` (double background; zinc-50 visible only as side gutters beside `max-w-3xl` on ContentPage, fully hidden on home because home main has no `max-w-`); (b) consent, guide, upload, report use `main.flex-1.items-center.justify-center.px-6.py-16` (report loaded: `py-12`, no centering) with an inner `max-w-sm space-y-6|8` column and no own background.
- Header and footer use `px-4` (`py-3` / `py-6`) with `mx-auto` but no `max-w-`; pages use `px-6 sm:px-16`, so horizontal edges do not align.
- Breakpoints in use: `sm:px-16` (home, ContentPage), `sm:grid-cols-2`, `lg:grid-cols-4` (home steps). No `md:`.
- `globals.css`: `:root` tokens + dark `prefers-color-scheme`; `body` sets background, colour and `font-family: Arial`; no height/margin rules.
- Text fallback: header, a flex-1 stretching content wrapper, and footer stack in a min-height-full column; pages differ in whether they centre a narrow card (`justify-center`) or fill a padded white main, which is where blank space arises.

### Content Pages (footer-menu-steps)

`/faq`, `/about`, `/terms`, `/disclaimer`, `/privacy` are thin server pages rendering `ContentPage` with data from `lib/pages.ts` (`PAGES`); each exports `metadata` titled `<Name> | DailyFace`. Privacy adds one child paragraph with a `Link` to `/consent`.
