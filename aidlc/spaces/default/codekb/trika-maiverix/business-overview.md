# Business Overview — trika-maiverix (Daily Face)

## Domain

Consumer skincare and personal health technology. The app gives people without access to a dermatologist a fast, plain-language read of their skin condition from a single selfie.

## Purpose

Daily Face is a hackathon prototype (Team Maverix, Trika Hackathon Dec 14–18 2026) that lets a user upload or capture a face photo and receive:

1. A structured **skin report** — skin type, visible concerns with severity and affected face zones, and an AI-written summary.
2. **Product recommendations** — a curated set of real Indian skincare products matched to the user's concerns, budget tier, and ingredient compatibility, each with an AI-written explanation.

## Key Functionality (as of commit 33773e8; `lib/` rows re-verified at dde73a9)

| Feature | Status |
|---|---|
| Guided photo upload (guide page → upload page) | Done |
| In-browser camera capture (`lib/cameraCapture`, rear camera, frame → JPEG) | Done (added by intent camera-capture-option, commit dde73a9) |
| Client-side face detection (MediaPipe FaceDetector) | Done |
| Client-side image resize to 1024 px max | Done |
| POST /api/analyze (stub — hardcoded JSON) | Stub only |
| Skin report page (type, severity badges, zones as text, derma banner, disclaimer) | Done against stub |
| Consent page (US-1) | Not started |
| Landing page (custom) | Not started — still create-next-app boilerplate |
| Concern → ingredient map (`lib/ingredientMap.ts`, task B2) | Not started — no file exists; source is SPEC.md §9 |
| Recommendation rules (task B3: look-for, avoid, candidates, score, pick by step) | Not started |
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

## Concern → Ingredient Domain (SPEC.md §8–§10)

The recommendation side of the product rests on one piece of domain knowledge: which ingredients help, and which to avoid, for each visible skin concern.

- **Concern vocabulary** (SPEC.md §8, frozen): `acne`, `dark_spots`, `pigmentation`, `enlarged_pores`, `dryness`, `oiliness`, `fine_lines`, `redness`, `dark_circles`. Sensitivity is reported separately in `sensitivity_flags` (`redness`, `irritation`, `none`).
- **Ingredient vocabulary**: the catalogue (SPEC.md §9) names ingredients by snake_case identifiers in `key_ingredients` and `all_ingredients` (example: `salicylic_acid`, `niacinamide`). No catalogue file exists yet, so these identifiers are not fixed anywhere in code.
- **Concern → ingredient map** (SPEC.md §9 table): seven rows, three of which cover two concerns each (`oiliness / enlarged pores`, `dark spots / pigmentation`, `redness / sensitivity`). Look-for entries are named ingredients; avoid entries mix ingredients (`fragrance`), ingredient classes (`heavy oils`, `comedogenic ingredients`, `strong acids`), strength qualifiers (`high-strength retinol`), product formats (`heavy creams`, `alcohol-heavy formulas`) and a conditional (`avoid strong actives if sensitive`). Two rows have no avoid entry.
- **Ownership and status**: the map is owned by BA / HR / PM and is explicitly marked as unreviewed: "a starting point, not a reviewed reference" (SPEC.md §9). PLAN.md task B2 repeats that it is marked unreviewed.
- **Use** (SPEC.md §10 steps 1–2): the look-for set is the union of look-for ingredients across the user's concerns; the avoid set is the union of avoid ingredients plus `fragrance` when `sensitivity_flags` contains `redness` or `irritation`. A catalogue product is dropped when any of its `all_ingredients` is in the avoid set, and scores +1 per `key_ingredient` in the look-for set. Test T4 (SPEC.md §13) requires that no recommended product contains an avoided ingredient.
- **Prescription items**: `adapalene` appears in the acne look-for list with a footnote that prescription-strength items are excluded from the catalogue.

## Primary Persona

Priya, 26, skincare beginner, Bengaluru — oily/breakout-prone skin, budget-conscious, mobile-first shopper who wants "what is my skin and what should I actually buy."

## Hackathon Scope Boundaries

In scope: guided upload, skin analysis, report, rule-based recommendations, LLM explanations, consent, disclaimer, mobile-first.
Out of scope: user accounts, payments, real-time video, progress tracking, shade matching, custom ML model training.
