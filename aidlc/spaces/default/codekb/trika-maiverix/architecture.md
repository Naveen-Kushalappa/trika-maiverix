# Architecture — trika-maiverix (Daily Face)

## Architecture Analysis

> The analyze, upload and report parts were re-read at 4bf6751. Parts about the homepage, layout, catalogue and recommend service keep the prose of earlier scans. See `reverse-engineering-timestamp.md`.

### System Overview

Single Next.js 16 (App Router) application deployed as one unit. No separate backend service. API routes in `app/api/` run as serverless functions (or Node.js handlers). The browser does significant pre-processing work (face count check, skin-landmark read, image resize) before the upload reaches the server. Two routes exist, both real: `POST /api/analyze` and `POST /api/recommend`. Both use the same Gemini then Groq provider layer, with separate daily caps.

### Architectural Style

Monolithic Next.js App — single deployable, all pages and API routes co-located. Evidence: single `package.json`, single `next.config.ts`, API routes under `app/api/`.

### Component Relationships

```mermaid
flowchart TD
    Browser["Browser (Client)"]
    Layout["RootLayout<br/>SiteHeader + SiteFooter"]
    Landing["LandingPage /"]
    SiteCfg["lib/site.ts<br/>links, steps, layout classes"]
    Consent["ConsentPage /consent"]
    GuidePage["GuidePage /upload/guide"]
    UploadPage["UploadPage /upload"]
    ReportPage["ReportPage /report"]
    RecPage["RecommendationsPage /recommendations"]
    Outcome["lib/analyzeOutcome<br/>report, retake or error"]
    Contract["lib/contract<br/>section 8 validator"]
    Messages["lib/qualityMessages"]
    AnalyzeAPI["POST /api/analyze"]
    AnalyzeSvc["lib/analyzeService<br/>prompt, upload, summary"]
    RecommendAPI["POST /api/recommend"]
    Providers["lib/llm<br/>Gemini, Groq, budget, config"]
    CameraCapture["lib/cameraCapture"]
    FaceCheck["lib/faceCheck (MediaPipe)"]
    ResizeImage["lib/resizeImage"]
    SessionStorage["sessionStorage<br/>df_analysis, df_skin_analysis, df_edits"]
    Rows["lib/reportRows"]
    Edits["lib/userEdits"]
    Routine["lib/routine"]
    ExternalCDN["External CDN and GCS<br/>MediaPipe WASM and models"]
    ProductImage["ProductImage"]
    CatalogueJSON["data/catalogue.json"]
    ImageHosts["13 external image hosts"]

    Browser --> Landing
    Layout --> SiteCfg
    Landing --> SiteCfg
    Landing --> Consent
    Consent --> GuidePage
    GuidePage --> UploadPage
    UploadPage --> CameraCapture
    UploadPage --> FaceCheck
    UploadPage --> ResizeImage
    UploadPage --> Outcome
    Outcome --> Contract
    Outcome --> Messages
    FaceCheck --> ExternalCDN
    UploadPage --> AnalyzeAPI
    AnalyzeAPI --> AnalyzeSvc
    AnalyzeSvc --> Contract
    AnalyzeSvc --> Providers
    UploadPage --> SessionStorage
    SessionStorage --> ReportPage
    SessionStorage --> RecPage
    ReportPage --> Rows
    ReportPage --> Edits
    ReportPage --> RecPage
    RecPage --> Edits
    RecPage --> Routine
    RecPage --> RecommendAPI
    RecommendAPI --> Providers
    RecommendAPI --> CatalogueJSON
    RecPage --> ProductImage
    ProductImage --> ImageHosts
    ReportPage -.-> Consent
    RecPage -.-> Consent
```

Text fallback: RootLayout wraps every page with SiteHeader and SiteFooter. Landing links to consent, consent to the guide, the guide to upload. The upload page offers camera capture or file choice, checks the face count, resizes and posts to `/api/analyze`. The service asks the providers and validates the answer with `lib/contract`. The browser passes the answer to `lib/analyzeOutcome`, which validates it again and decides between report, retake and error. A usable result goes to sessionStorage, where the report and recommendations pages read it. User edits are saved in `df_edits`. The recommendations page posts the edited analysis to `/api/recommend`, shows product cards and builds the routine. Product photos load from 13 external hosts.

### Analyze Endpoint (delivered by PR #13, verified at 4bf6751)

- **Route**: `app/api/analyze/route.ts` (21 lines) builds the deps once per process, starts an 18 s abort timer, reads the photo with `readPhoto` and calls `handleAnalyze`.
- **Upload**: multipart field `front`, 4 MB limit, type judged from the first bytes (JPEG or PNG). `left` and `right` are not read.
- **Attempts**: at most two, Gemini (12 s) then Groq (6 s, needs 3 s left), or the only enabled provider twice (`lib/analyzeService.ts:36-42`, `:153-157`). The second runs only after a failure or an invalid answer. An "unusable photo" answer is valid and ends the loop (`:203-209`).
- **Prompt**: fixed text with no request data, temperature 0, 1500 output tokens.
- **Validation**: strict. An unknown value or a wrong type makes the whole answer invalid; extra fields are dropped.
- **Summary**: the model's own summary is kept when it passes the checks, otherwise a template replaces it. The checks know skin types, concerns, zones and claim words; they know nothing about filters.
- **No cache**: photo analyses are never cached. Each submit is a new call counted against 150 per UTC day.
- **Client**: 22 s timeout, one decision function, consent cleared only when the server has answered about the photo.

### Filtered Photo Handling (filter-warning scan, 2026-12-17)

The vision model is the only filter detector. The browser check only counts faces (`lib/faceCheck.ts:64-71`).

```mermaid
flowchart TD
    P["Filtered photo reaches the model"]
    Q{"photo_quality.usable"}
    F["usable false, reason filter_detected<br/>no skin data asked for"]
    T["usable true, reason filter_detected<br/>full analysis"]
    QF["qualityFail replaces the answer"]
    DR["reason overwritten with null"]
    RT["Retake message<br/>nothing stored, no report"]
    RP["Report shown<br/>no mention of a filter"]

    P --> Q
    Q -->|false| F
    Q -->|true| T
    F --> QF
    QF --> RT
    T --> DR
    DR --> RP
```

Text fallback: if the model says the photo is unusable because of a filter, the validator replaces the answer with the fixed failure shape, and the user sees a retake message and no report. If the model says the photo is usable but names the filter, the analysis is kept, the reason is overwritten with null, and the report says nothing about it.

| Step | Where | What happens to the signal |
|---|---|---|
| Prompt | `lib/analyzePrompt.ts:40` | Lists "a filter or heavy editing (filter_detected)" as a reason to set `usable` to false, then "add nothing else about the skin" |
| Prompt | `lib/analyzePrompt.ts:25-26`, `:36` | `reason` must be null when usable; "Describe the skin you see even if the photo looks polished." |
| Schema | `lib/analyzePrompt.ts:65-72` | Already allows any reason beside `usable: true` |
| Validator | `lib/contract.ts:145-149` | Unusable: whole answer replaced, skin data lost |
| Validator | `lib/contract.ts:151-156`, `:170` | Usable with a reason: reason dropped |
| Decision | `lib/analyzeOutcome.ts:54-63` | Unusable: retake. Usable: validated again in the browser, so a reason would be dropped a second time |
| Storage | `app/upload/page.tsx:280` | `df_analysis` includes `photo_quality`, today always `{ usable: true, reason: null }` |
| Report | `app/report/page.tsx:20-27` | The local type has no `photo_quality`; nothing reads it |
| Products | `lib/recommendInput.ts:125-131` | Drops `photo_quality`; matching, prompts and the cache key are unaffected |

Constraints for a change:
- The §8 contract is frozen; only existing fields and values may carry the signal (`api-documentation.md`, "Filter signal and the contract").
- The page alone cannot fix it: an unusable answer holds no skin data.
- Too dark, blurry, hidden face and several faces must keep the retake flow (SPEC US-3 AC2).
- The upload page leaves for `/report` as soon as the result is stored (`app/upload/page.tsx:291`). The report already has an amber notice style (`app/report/page.tsx:131-136`).

### Recommendations Wiring (delivered by B4; edits, allergies and routine added later)

SPEC §7 and §10 design: rules pick, AI explains. The page posts the stored analysis with the user's edits, the budget choice and any allergies to `POST /api/recommend`; the route cleans the body (`lib/recommendInput.ts`), picks with `lib/recommend.ts`, asks Gemini then Groq for the `why` sentences inside one 4.5 s deadline, checks them with the explanation guard, and falls back to template sentences. The earlier mock (`lib/mockRecommend.ts`) no longer exists.

```mermaid
flowchart TD
    SS["sessionStorage<br/>df_analysis, df_edits"]
    RecPage["RecommendationsPage"]
    Edits["lib/userEdits<br/>applyEdits"]
    Client["lib/recommendClient"]
    Route["app/api/recommend/route.ts"]
    Service["lib/recommendService"]
    Input["lib/recommendInput<br/>clean body"]
    Rules["lib/recommend<br/>candidates, score, pickByStep"]
    Why["lib/recommendWhy<br/>prompt, parse, template"]
    LLM["lib/llm<br/>Gemini then Groq"]
    Guard["lib/explanationGuard"]
    Data["data/catalogue.json"]
    Card["ProductCard and ProductImage"]
    Routine["lib/routine<br/>buildRoutine"]

    SS --> RecPage
    RecPage --> Edits
    RecPage --> Client
    Client --> Route
    Route --> Service
    Service --> Input
    Service --> Rules
    Service --> Why
    Service --> LLM
    Why --> Guard
    Rules --> Data
    RecPage --> Card
    RecPage --> Routine
```

Text fallback: the page applies the user's edits, then calls the client wrapper, the route and the service. The service validates, picks products with pure code and leaves out allergy ingredients, asks the providers in order for sentences about those products only, checks them, and answers with products plus `why`. The page shows cards and builds the morning and night routine from the same products with rules, not AI. Allergies are part of the sentence cache key but are not sent to the model.

### Product Image Display (fixed by PR #15)

`productImageSrc` (`lib/recommendations.ts:96-106`) returns an in-app path or an absolute `http(s)://` URL, otherwise null. `next.config.ts` lists the 13 external hosts in `images.remotePatterns`. `ProductImage` shows the photo, or a drawing per product step when there is no image or it fails to load. 26 of 63 products have an image. SPEC §9 still describes external addresses as showing a drawing.

### Recommend Route Integration Points (provider-recommend-api scan, 2026-12-16, historical)

Written at commit 765b18c, before B4; kept as prior prose. The seams it named were implemented: `getRecommendations` now lives in `lib/recommendClient.ts` and throws `RecommendError` on a non-ok answer; `'all'` maps to an absent `budget_tier`; the route validates and narrows the analysis first (a quality-fail object is rejected as `invalid_analysis`); `cacheComponents: true` does not affect the POST handler. `.env.example` documents eight server-only names and `recommendSecurity.test.ts` bans `NEXT_PUBLIC_*KEY|SECRET|TOKEN` in `app/` and `lib/`. `.env.local` was not opened.

### Data Flow

1. User lands on /upload/guide — static tips, including "No makeup, no filters"; how the photo is used is explained on the consent page.
2. User picks a file or opens the camera; both paths end in `handleFile` (`app/upload/page.tsx:103`), which checks consent and size (10 MB or less) and creates a local object URL for preview.
3. On submit (`handleSubmit`, `:194`): `checkFace` validates the face count; `analyzeSkinFromFile` runs the landmark read (non-fatal); `resizeImage` scales to 1024 px max. The resized photo is kept in memory for a retry.
4. `sendPhoto` (`:246`) posts `multipart/form-data` with the JPEG as `front` and a 22 s timeout.
5. The route returns the section 8 JSON plus `summary`, or the error envelope.
6. `decideAnalyzeOutcome` returns `report`, `retake` or `error`. Consent is cleared for the first two.
7. `report`: `df_analysis` is written, `df_edits` removed, `df_skin_analysis` written when present, and the router opens /report. Nothing is stored for the other two.
8. /report shows the result with the user's edits applied. "Edit details and allergies" saves `df_edits`.
9. /recommendations reads `df_analysis` and `df_edits`, requests products for the chosen budget, and shows cards and the routine.

### Key Design Decisions

| Decision | Rationale |
|---|---|
| Client-side face check before upload | Saves server round-trip for obviously bad photos; lighter FaceDetector chosen over FaceLandmarker |
| Client-side resize (OffscreenCanvas) | Reduces upload payload; works in modern mobile browsers |
| sessionStorage for analysis hand-off | Stateless by default; avoids URL length limits and server state |
| MediaPipe lazy-imported on submit | Avoids bundling ~8 MB WASM at build time |
| Hand-written strict validator shared by server and browser | No new dependency; untrusted model output is checked on both sides |
| Usable wins over a stray quality reason (`lib/contract.ts:151-153`) | Gemini called a polished photo usable and still named a reason; the full analysis was kept. The reason is lost as a side effect |
| Page decision in a pure module (`lib/analyzeOutcome.ts`) | The page has no automated test, so the logic is tested apart from it |
| Summary written in the photo call | One call keeps the wait under 20 s and halves the cost |
| User edits kept apart from the analysis | The §8 contract stays unchanged |
| Singleton MediaPipe detector | Acceptable for single-user browser context; ponytail comment marks it |
| Provider layer on plain `fetch`, fixed error kinds, injected deps | No SDK dependency (SPEC §15); adapters never throw or leak raw error text; tests need no key or network |
| One service instance per process, per route | Keeps the daily cap (and the recommend cache) across calls; in-memory only, best effort on serverless |

### Consent Hook Points (historical, from photo-consent-page; since implemented)

Consent exists as `/consent`, `ConsentGuard`, `lib/consent.ts` and `sessionStorage['df_consent']`. The earlier pre-implementation analysis (commit dde73a9) named these points, all since covered in the browser: the guide and upload pages, the camera and file chooser, and submit. One limit still stands: `/api/analyze` has no consent check, so consent is client-side only; a server-side record or header would need a new contract.

### Layout and Styling Conventions

- `app/layout.tsx` is the only shell: Plus Jakarta Sans and Geist Mono (`next/font/google`) as CSS variables on `<html>`, `body.min-h-full.flex.flex-col`, then SiteHeader, one `flex-1` content div, SiteFooter. Each page supplies its own `<main>`.
- Styling: Tailwind v4 utilities only. Brand tokens live in `app/globals.css` (values in `component-inventory.md`, GlobalStyles) and change by themselves in dark mode through `prefers-color-scheme`.
- Components use the tokens (`text-muted`, `bg-surface`, `border-surface-border`, `bg-brand-soft`, `text-accent`). Amber (`accent`, `accent-soft`) is for warnings only.
- Routes and links: `/` -> `/consent` -> `/upload/guide` -> `/upload` -> `/report` -> `/recommendations`; internal links use `next/link` with absolute paths.
- Next 16 `cacheComponents: true` (and `partialPrefetching`): `Copyright.tsx` uses `'use cache'` + `cacheLife('days')` and is wrapped in `Suspense` so the `new Date()` year read is allowed at prerender; new server pages should avoid request-time/dynamic reads outside such a pattern.

### Header, Footer and Homepage Wiring

- Header/footer links are data in `lib/site.ts` (`NAV_LINKS`, `FOOTER_LINKS`, each `{label, href, testId, button?}`), rendered by `SiteHeader`/`SiteFooter` with `next/link`. Homepage steps come from `HOW_IT_WORKS_STEPS` (`{title, text}`) rendered by `HowItWorks` as an `<ol>` in `section#how-it-works`.
- Tests (`__tests__/site.test.ts`, node:test) pin the link lists and search page and layout source text.

### Layout and Spacing Structure

The responsive-spacing work replaced per-page padding with shared classes in `lib/site.ts`: `CONTAINER_CLASS` (header, footer), `PAGE_MAIN_CLASS` (home, content pages), `CARD_MAIN_CLASS` plus `CARD_CLASS` (consent, guide, upload, report, recommendations). All share `max-w-5xl px-4`, so edges line up. Only the layout wrapper uses `flex-1`. `layout.test.ts` pins these rules for every page except recommendations.

Text fallback: header, stretching content wrapper and footer stack in a full-height column; every page's `<main>` uses one of two shared shells, and card pages place one narrow card inside it.

### Content Pages (footer-menu-steps; updated for PR #16)

`/faq`, `/about`, `/terms`, `/disclaimer`, `/privacy` are thin server pages rendering `ContentPage` with data from `lib/pages.ts` (`PAGES`); each exports `metadata` titled `<Name> | DailyFace`. Privacy adds one child paragraph with a `Link` to `/consent`.

```mermaid
flowchart LR
    Consent["lib/consent.ts<br/>CONSENT_NOTICE"]
    Site["lib/site.ts<br/>DISCLAIMER"]
    Pages["lib/pages.ts<br/>PAGES"]
    Routes["app/about, app/privacy<br/>and three more pages"]
    Shell["ContentPage"]
    Consent --> Pages
    Site --> Pages
    Pages --> Routes
    Routes --> Shell
```

Text fallback: shared sentences from `lib/consent.ts` and `lib/site.ts` feed the page text in `lib/pages.ts`; each route passes its entry to `ContentPage`, which renders it.

Content shape: a section is `{ heading, body, list?, link? }`. `body` strings render as paragraphs, or as a bulleted or numbered list when `list` is set. `link` turns the first match of its words into a link. `intro` is optional. Other markup in the strings would show literally.

### Improvement Opportunities

- Tell the user when the model names a filter instead of dropping it (this intent).
- Use `needsDermatologistBanner` on the report page as well, so both pages follow the same safety rule.
- Remove an old `df_skin_analysis` when the new browser-side read fails.
- Guard `JSON.parse` of stored results on the report and recommendations pages.
- Replace sessionStorage hand-off with URL param or server-side session for resilience to direct navigation.
- Add CDN fallback or local copy of MediaPipe WASM for offline/poor-network scenarios; pin the `@latest` CDN URL.

## Interaction Diagrams

### Photo Upload and Analysis Flow (current)

Consent is enforced by `ConsentGuard` before this flow starts.

```mermaid
sequenceDiagram
    participant U as User
    participant UP as UploadPage
    participant FC as lib/faceCheck
    participant API as /api/analyze
    participant P as Gemini then Groq
    participant D as lib/analyzeOutcome
    participant SS as sessionStorage
    participant RP as ReportPage

    U->>UP: selects file or opens camera
    U->>UP: Analyse my skin
    UP->>FC: checkFace(file)
    FC-->>UP: ok, no_face or multiple_faces
    alt face check fails
        UP->>U: face check message
    else face ok
        UP->>FC: analyzeSkinFromFile(file), non-fatal
        UP->>UP: resizeImage, longest edge 1024 px
        UP->>API: POST multipart field front
        API->>P: photo, fixed prompt, schema
        P-->>API: JSON text
        API->>API: validate, settle summary
        API-->>UP: section 8 JSON plus summary, or error envelope
        UP->>D: decideAnalyzeOutcome
        alt usable photo
            D-->>UP: report
            UP->>SS: df_analysis, df_skin_analysis, remove df_edits
            UP->>RP: open /report
            RP->>U: skin report
        else unusable photo, filter_detected included
            D-->>UP: retake
            UP->>U: reason message and Choose another photo
        else failure
            D-->>UP: error
            UP->>U: friendly message and Try again
        end
    end
```

Text fallback: the user picks a photo and submits. The page checks the face count, reads skin landmarks, resizes and posts the JPEG. The route asks Gemini, then Groq if the first fails or answers badly, and returns a validated result or an error. The page stores a usable result and opens the report. An unusable photo, including a filtered one, shows its reason and asks for another photo. A failure offers a retry with the same photo and keeps consent.

### Recommendations Page (current)

```mermaid
sequenceDiagram
    participant U as User
    participant RC as RecommendationsPage
    participant SS as sessionStorage
    participant CL as lib/recommendClient
    participant API as /api/recommend

    U->>RC: opens /recommendations
    RC->>SS: getItem df_analysis and df_edits
    alt no analysis
        RC->>U: No analysis found, link to /consent
    else analysis found
        RC->>CL: getRecommendations(edited analysis, choice, allergies)
        CL->>API: POST analysis, budget_tier, allergies
        alt request fails
            API-->>CL: error envelope or network failure
            CL-->>RC: RecommendError (status, code)
            RC->>U: error text and Try again, or Retake photo
        else products returned
            API-->>RC: products with why
            RC->>U: cards with photos or drawings, and the routine
        end
        U->>RC: picks another budget
        RC->>CL: getRecommendations with the new choice
    end
```

Text fallback: the page reads the analysis and the edits, asks the route for products, then shows cards and the morning and night routine. A refused analysis offers a retake; other failures offer a retry.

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
    I-->>S: analysis, budgetTier, allergies or error code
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
