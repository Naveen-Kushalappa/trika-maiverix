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
| Consent page (US-1, PLAN task C1) | Not started — no consent code exists anywhere in the repo |
| Landing page (custom, task C2) | Not started — still create-next-app boilerplate |
| POST /api/recommend | Not started |
| Product catalogue | Not started |
| Face-zone overlay (FaceLandmarker) | Not started |
| Recommendations UI | Not started |
| Zod contract validation | Not started |

## Business Rules

- Photos are stateless: processed in memory, never persisted to disk or a database.
- Product selection is deterministic rule-based code; the LLM writes explanations only for products already chosen.
- A medical disclaimer is always visible; a dermatologist referral banner appears when any concern is `severe` or `referral_flag` is true.
- Analysis JSON follows a fixed schema (SPEC.md §8) frozen after Tue noon.
- API keys live server-side only; never bundled into the frontend.

## Consent Requirements (this intent, photo-consent-page)

- SPEC US-1 (`SPEC.md:55-58`): a pre-upload screen with three statements — analysis-only use; not stored after the session unless the user opts in; cosmetic guidance, not medical advice — plus an "I agree" checkbox that gates continuing.
- PLAN task C1 (`PLAN.md:37`): `/consent` page, required checkbox, Continue disabled until ticked, and it must gate `/upload/guide`. Task C2 points the landing CTA at consent.
- SPEC §5 flow: Landing → Consent → Photo guidance → Upload. SPEC §12: consent "in line with India's DPDP Act principles".
- Open design choices (not specified): notice content, purpose limitation, withdrawal, and the storage opt-in (the app has no storage, so the opt-in controls nothing yet).

## Primary Persona

Priya, 26, skincare beginner, Bengaluru — oily/breakout-prone skin, budget-conscious, mobile-first shopper who wants "what is my skin and what should I actually buy."

## Hackathon Scope Boundaries

In scope: guided upload, skin analysis, report, rule-based recommendations, LLM explanations, consent, disclaimer, mobile-first.
Out of scope: user accounts, payments, real-time video, progress tracking, shade matching, custom ML model training.
