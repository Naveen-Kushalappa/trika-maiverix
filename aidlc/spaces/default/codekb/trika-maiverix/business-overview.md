# Business Overview — trika-maiverix (Daily Face)

## Domain

Consumer skincare and personal health technology. The app gives people without access to a dermatologist a fast, plain-language read of their skin condition from a single selfie.

## Purpose

Daily Face is a hackathon prototype (Team Maverix, Trika Hackathon Dec 14–18 2026) that lets a user upload or capture a face photo and receive:

1. A structured **skin report** — skin type, visible concerns with severity and affected face zones, and an AI-written summary.
2. **Product recommendations** — a curated set of real Indian skincare products matched to the user's concerns, budget tier, and ingredient compatibility, each with an AI-written explanation.

## Key Functionality (as of commit dde73a9)

| Feature | Status |
|---|---|
| Guided photo upload (guide page → upload page) | Done |
| Camera capture alongside file upload (`lib/cameraCapture.ts`) | Done |
| Client-side face detection (MediaPipe FaceDetector) | Done |
| Client-side image resize to 1024 px max | Done |
| POST /api/analyze (stub — hardcoded JSON) | Stub only |
| Skin report page (type, severity badges, zones as text, derma banner, disclaimer) | Done against stub |
| Consent page (US-1, PLAN task C1) | Done (`app/consent/page.tsx`, `lib/consent.ts`, `ConsentGuard`) |
| Landing page (custom, task C2) | In progress — intent 261216-dailyface-homepage: header, footer, logo, copyright, app name "DailyFace"; page is still boilerplate |
| POST /api/recommend | Not started (PLAN B4) |
| Product catalogue | `data/catalogue.json` (44 products), types in `lib/catalogue.ts` (B1, B5) |
| Ingredient look-for / avoid rules | `lib/ingredientMap.ts` `lookFor`/`avoid` (B2), unreviewed |
| Explanation guard | `lib/explanationGuard.ts` (B6) |
| Candidate filter, scoring, pick-by-step (B3 remainder) | Not started |
| Face-zone overlay (FaceLandmarker) | Not started |
| Recommendations UI and budget selector (C3, C4) | Not started; intent 261216-product-recommendations |
| Zod contract validation | Not started |

## Business Rules

- Photos are stateless: processed in memory, never persisted to disk or a database.
- Product selection is deterministic rule-based code; the LLM writes explanations only for products already chosen.
- A medical disclaimer is always visible; a dermatologist referral banner appears when any concern is `severe` or `referral_flag` is true.
- Analysis JSON follows a fixed schema (SPEC.md §8) frozen after Tue noon.
- API keys live server-side only; never bundled into the frontend.

## Homepage Intent (261216-dailyface-homepage)

Request: homepage with header and footer layout, logo and copyright added, application name DailyFace. Current state: no header, footer or logo exists; layout title is "Create Next App"; UI spells the name "Daily Face" once (report disclaimer); package name is `dailyface`. Homepage "Get started" CTA must keep leading to `/consent`.

## Footer, Menu and Steps Intent (261216-footer-menu-steps)

Request: footer pages FAQ, Privacy, About Us, Terms & Conditions, Disclaimer and Get Started; remove Home and How it works from the menu; add About Us to the header menu; replace the homepage How it works text with step images. Current state: header = Home, How it works, Privacy (-> /consent), Get started; footer = Home, Get started + disclaimer + copyright; no FAQ/About/Terms/Disclaimer pages; How it works is a four-item text list (see architecture.md and component-inventory.md).

## Consent Requirements (prior intent, photo-consent-page; now implemented)

- SPEC US-1 (`SPEC.md:55-58`): a pre-upload screen with three statements — analysis-only use; not stored after the session unless the user opts in; cosmetic guidance, not medical advice — plus an "I agree" checkbox that gates continuing.
- PLAN task C1 (`PLAN.md:37`): `/consent` page, required checkbox, Continue disabled until ticked, and it must gate `/upload/guide`. Task C2 points the landing CTA at consent.
- SPEC §5 flow: Landing → Consent → Photo guidance → Upload. SPEC §12: consent "in line with India's DPDP Act principles".
- Open design choices (not specified): notice content, purpose limitation, withdrawal, and the storage opt-in (the app has no storage, so the opt-in controls nothing yet).

## Primary Persona

Priya, 26, skincare beginner, Bengaluru — oily/breakout-prone skin, budget-conscious, mobile-first shopper who wants "what is my skin and what should I actually buy."

## Hackathon Scope Boundaries

In scope: guided upload, skin analysis, report, rule-based recommendations, LLM explanations, consent, disclaimer, mobile-first.
Out of scope: user accounts, payments, real-time video, progress tracking, shade matching, custom ML model training.

## Responsive Spacing Intent (261216-responsive-spacing)
Request: make the UI responsive and fix excess whitespace and gaps. Scope is visual layout only (header, footer, homepage, content pages, consent/guide/upload/report); no behaviour or copy change. Findings are in `architecture.md` (Layout and Spacing Structure) and the intent's `developer-scan.md`.

## Product Recommendations Intent (261216-product-recommendations)
Request: build product recommendations with a budget selector (SPEC US-6). Acceptance: tier choice Budget under 500, Mid 500 to 1,500, Premium above 1,500, default all tiers (AC1); 3 to 6 products grouped by step cleanser, treatment, moisturiser, sunscreen (AC2); only catalogue products, the LLM never adds any (AC3); nothing containing an avoid-list ingredient (AC4); each shows name, brand, price, key ingredients and a 1 to 2 sentence LLM "why" (AC5); sunscreen always recommended (AC6). Current state: the pure rules building blocks and the 44-product catalogue exist; the selection functions, the endpoint and the page do not (see `api-documentation.md`, `component-inventory.md`).
