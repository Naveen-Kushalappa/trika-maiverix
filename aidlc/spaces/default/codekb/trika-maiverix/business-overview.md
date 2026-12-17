# Business Overview — trika-maiverix (Daily Face)

## Domain

Consumer skincare and personal health technology. The app gives people without access to a dermatologist a fast, plain-language read of their skin condition from a single selfie.

## Purpose

Daily Face is a hackathon prototype (Team Maverix, Trika Hackathon Dec 14–18 2026) that lets a user upload or capture a face photo and receive:

1. A structured **skin report** — skin type, visible concerns with severity and affected face zones, and an AI-written summary. The user can correct the result and flag allergies.
2. **Product recommendations** — a curated set of real Indian skincare products matched to the user's concerns, budget tier, and ingredient compatibility, each with an AI-written explanation, plus a morning and night routine.

## Key Functionality (refreshed at commit 4bf6751)

| Feature | Status |
|---|---|
| Guided photo upload (guide page → upload page) | Done |
| Camera capture alongside file upload (`lib/cameraCapture.ts`) | Done |
| Client-side face count check (MediaPipe FaceDetector) | Done; it does not look for filters |
| Client-side image resize to 1024 px max | Done |
| POST /api/analyze | Done (PR #13): Gemini vision, then Groq, strict §8 validation, summary checks with a template fallback, daily cap |
| Retake and retry flow on the upload page | Done: an unusable photo offers "Choose another photo"; a failed analysis offers "Try again" with the same photo |
| Skin report page | Done; AI result first, browser-side analysis for skin colour and swellness, or for everything when there is no AI result |
| Report editing and allergies | Done (PR #18): skin type, wrong concerns, 15 allergy ingredients (`lib/userEdits.ts`) |
| Consent page (US-1, PLAN task C1) | Done (`app/consent/page.tsx`, `lib/consent.ts`, `ConsentGuard`) |
| Landing page (custom, task C2) | Done: hero, sample face illustration, How it works cards, header, footer, logo |
| Recommendations page and budget selector (C3, C4) | Done; calls the real route through `lib/recommendClient.ts` |
| POST /api/recommend (B4) | Done (`app/api/recommend/route.ts`, `lib/recommendService.ts`) |
| AM/PM routine (US-7) | Done (PR #17): rules only, `lib/routine.ts`, shown under the products |
| Server-side LLM provider layer (Gemini first, Groq second) | Done (`lib/llm/`); text, plus one optional image |
| Product catalogue | Done: `data/catalogue.json`, **63 products** (cleanser 12, treatment 32, moisturiser 10, sunscreen 9); **26 products have `image_url` values** (all absolute `https://` URLs) |
| Ingredient map and per-concern look-for/avoid lists (B2) | Done in `lib/ingredientMap.ts`; marked UNREVIEWED by the BA/HR/PM owners |
| Matching functions `candidates`, `score`, `pickByStep` (B3, SPEC §10 steps 3-5) | Done in `lib/recommend.ts`; called by the recommend service |
| Explanation guard | `lib/explanationGuard.ts` (B6) |
| Product images on recommendations page | Done (PR #15): `productImageSrc` accepts external URLs and `next.config.ts` lists the 13 hosts |
| Contract validation (PLAN A1) | Done as a hand-written validator in `lib/contract.ts`; no zod, and no `mocks/` folder |

## Business Rules

- Photos are stateless: processed in memory, never persisted to disk or a database.
- Product selection is deterministic rule-based code; the LLM writes explanations only for products already chosen.
- A medical disclaimer is always visible; a dermatologist referral banner appears when any concern is `severe` or `referral_flag` is true (the report page currently checks only `referral_flag`, see `code-quality-assessment.md`).
- Analysis JSON follows a fixed schema (SPEC.md §8) frozen after Tue noon.
- The analysis route never invents a result: with no valid answer in two attempts it returns a friendly error.
- A photo the model calls unusable gives no report at all. Today this includes a photo with a filter.
- API keys live server-side only; never bundled into the frontend.
- No analytics on the upload page; consent text promises the photo is not stored and not used to train AI models, which holds only if the chosen vision provider's terms allow it.

## Filter Warning Intent (261217-filter-warning — active)

Request: "if image filters were present in uploaded file show a warning and proceed with analysis".

- **Today**: the vision model is the only filter detector. When it reports `filter_detected` the user is asked for another photo and gets no report. When it analyses the photo anyway and names the filter, the code drops that note, so the user is never told.
- **Asked for**: the report still appears, with a warning that a filter may be present.
- **SPEC position**: US-2 AC1 (guidance says no filters) is unaffected. US-3 AC2 asks for retake guidance only when `photo_quality.usable` is false. No SPEC line describes a warning that continues, so the behaviour is new and needs an agreed requirement.
- **Limit**: the §8 contract is frozen. It already has `filter_detected` as a reason value; see `api-documentation.md`, "Filter signal and the contract".
- **Unknown**: how often the model notices a filter. The code records one observed case (Gemini, polished stock photo).

The flow is in `architecture.md`, "Filtered Photo Handling"; the affected files and tests are in `dependencies.md`, "Change Impact: filter warning".

## About Us Content Intent (261217-about-us-content, delivered)

The About Us text was replaced with the supplied copy (PR #16). The text is data in `lib/pages.ts`. `PageSection` gained a bulleted or numbered list and one link per section, which `ContentPage` renders. The site page is titled "Privacy", not "Privacy Policy"; its promise, taken from the consent notice, is that the photo is not stored.

## Product Image Fix Intent (261217-product-image-fix, delivered)

Request: "Recommendations page is showing generic images. Need to show product images from updated catalogue.json file." Delivered in PR #15: `productImageSrc` now also accepts absolute `http(s)://` URLs and `next.config.ts` has `images.remotePatterns` for the 13 hosts. Products without an image still show a drawing. SPEC §9 still says an address on another website shows a drawing, which no longer matches the code.

## Real Analyze Endpoint Intent (261217-real-analyze-endpoint, delivered)

Request: PLAN A3 + A4 + A5 in one PR. Delivered in PR #13. The stub was replaced by a real vision call with validation, one retry, a checked summary, and the retake and retry flow.

- Acceptance sources: US-3 AC2 (show the returned reason and retake guidance), US-4 AC1-AC3 (always valid output, retry once then friendly error, under 20 s), US-5 AC3 (summary from the structured result only).
- Decisions recorded in SPEC §15: the summary comes from the same photo call; consent is kept until the server has answered about the photo; 150 analysis calls per UTC day; a 4 MB photo limit.

## Provider and Recommend API Intent (261216-provider-recommend-api, delivered)

Request (PLAN B4): `POST /api/recommend` plus a reusable server-only LLM provider layer, Gemini first and Groq as fallback, and replace the mock on the recommendations page with the real route. Since delivered (commits 163fd18, a80ea8f).

- Business rule it keeps: the code picks products (SPEC §10 steps 1 to 5, `lib/recommend.ts`); the LLM only writes the "why this suits you" sentence for products already chosen; `guardExplanation` post-checks that text (SPEC §13 T5); a template sentence is used when the LLM fails.
- Targets: recommendations in under 5 s (SPEC §12; the service deadline is 4.5 s); keys server-side only (SPEC §12, T8); errors as `{ "error": { "code", "message" } }` (SPEC §11).
- Closed the earlier gap: US-6 AC4 (no avoid-list ingredient) and AC5 (LLM text) were not met by the mock, which ignored the analysis.

## Recommendations Redesign Intent (261216-recommendations-redesign, delivered)

Request: redesign the recommendation page with a better UI, add product images if possible, and update the spec for any change made.

- SPEC US-6 AC5 now lists a picture on each card: a photo, or a drawing of the product type when there is no photo.
- Real e-commerce links are out of scope (SPEC §3).
- The official brand palette is teal with an amber accent (`app/globals.css`).

## Product Recommendations Intent (261216-product-recommendations)

Delivered the page described above. Acceptance (SPEC US-6): tier choice Budget under 500, Mid 500 to 1,500, Premium above 1,500, default all tiers (AC1); 3 to 6 products grouped by step cleanser, treatment, moisturiser, sunscreen (AC2); only catalogue products, the LLM never adds any (AC3); nothing containing an avoid-list ingredient (AC4); each shows name, brand, price, key ingredients and a 1 to 2 sentence LLM "why" (AC5); sunscreen always recommended (AC6). AC4 and the LLM text were met only once B4 replaced the mock.

## Matching Rules (SPEC §10)

- Look-for and avoid ingredient lists come from the concern tables in `lib/ingredientMap.ts`; `fragrance` is added to avoid when a sensitivity flag is `redness` or `irritation`. Ingredients the user flags as allergies are avoided as well.
- Candidates: product `skin_types` includes the user's skin type, no ingredient of the product is on the avoid list, and the tier equals the budget tier when one is given.
- Score: +3 per matching concern in `targets`, weighted by severity (mild 1, moderate 2, severe 3), plus +1 per `key_ingredient` in look-for.
- Pick: treatment top 1 to 2; cleanser, moisturiser and sunscreen always one. The LLM only explains the products already chosen.
- Data caveat: prices and ingredient lists are approximate (`data/CATALOGUE_NOTES.md`); the premium tier has one product per step.

## Homepage Intent (261216-dailyface-homepage, historical)

Request: homepage with header and footer layout, logo and copyright added, application name DailyFace. Since delivered. Homepage "Get started" CTA must keep leading to `/consent`.

## Footer, Menu and Steps Intent (261216-footer-menu-steps, historical)

Request: footer pages FAQ, Privacy, About Us, Terms & Conditions, Disclaimer and Get Started; remove Home and How it works from the menu; add About Us to the header menu; replace the homepage How it works text with step images. Since delivered (see `component-inventory.md`).

## Consent Requirements (prior intent, photo-consent-page; now implemented)

- SPEC US-1 (`SPEC.md:55-58`): a pre-upload screen with three statements — analysis-only use; not stored after the session unless the user opts in; cosmetic guidance, not medical advice — plus an "I agree" checkbox that gates continuing.
- PLAN task C1 (`PLAN.md:37`): `/consent` page, required checkbox, Continue disabled until ticked, and it must gate `/upload/guide`. Task C2 points the landing CTA at consent.
- SPEC §5 flow: Landing → Consent → Photo guidance → Upload. SPEC §12: consent "in line with India's DPDP Act principles".
- Open design choices (not specified): notice content, purpose limitation, withdrawal, and the storage opt-in (the app has no storage, so the opt-in controls nothing yet).

## Primary Persona

Priya, 26, skincare beginner, Bengaluru — oily/breakout-prone skin, budget-conscious, mobile-first shopper who wants "what is my skin and what should I actually buy."

## Hackathon Scope Boundaries

In scope: guided upload, skin analysis, report, rule-based recommendations, LLM explanations, consent, disclaimer, mobile-first; the stretch AM/PM routine was started by an owner decision (SPEC §15).
Out of scope: user accounts, payments, real-time video, progress tracking, shade matching, custom ML model training, real e-commerce links.

## Responsive Spacing Intent (261216-responsive-spacing, historical)

Request: make the UI responsive and fix excess whitespace and gaps. Scope is visual layout only (header, footer, homepage, content pages, consent/guide/upload/report); no behaviour or copy change. Since delivered as the shared layout classes in `lib/site.ts` (see `architecture.md`, Layout and Spacing Structure).
