# Business Overview — trika-maiverix (Daily Face)

## Domain

Consumer skincare and personal health technology. The app gives people without access to a dermatologist a fast, plain-language read of their skin condition from a single selfie.

## Purpose

Daily Face is a hackathon prototype (Team Maverix, Trika Hackathon Dec 14–18 2026) that lets a user upload or capture a face photo and receive:

1. A structured **skin report** — skin type, visible concerns with severity and affected face zones, and an AI-written summary.
2. **Product recommendations** — a curated set of real Indian skincare products matched to the user's concerns, budget tier, and ingredient compatibility, each with an AI-written explanation.

## Key Functionality (refreshed at commit 16c84e5 for the recommendations / catalogue area)

| Feature | Status |
|---|---|
| Guided photo upload (guide page → upload page) | Done |
| Camera capture alongside file upload (`lib/cameraCapture.ts`) | Done |
| Client-side face detection (MediaPipe FaceDetector) | Done |
| Client-side image resize to 1024 px max | Done |
| POST /api/analyze (stub — hardcoded JSON) | Stub only; being replaced by intent 261217-real-analyze-endpoint (PLAN A3, A4, A5) |
| Skin report page (type, severity badges, zones as text, derma banner, disclaimer) | Done; also shows an optional browser-side "Skin analysis" block from `df_skin_analysis` |
| Consent page (US-1, PLAN task C1) | Done (`app/consent/page.tsx`, `lib/consent.ts`, `ConsentGuard`) |
| Landing page (custom, task C2) | Done: hero, sample face illustration, How it works cards, header, footer, logo |
| Recommendations page and budget selector (C3, C4) | Done; calls the real route through `lib/recommendClient.ts` |
| POST /api/recommend (B4) | Done (`app/api/recommend/route.ts`, `lib/recommendService.ts`) |
| Server-side LLM provider layer (Gemini first, Groq second, template fallback) | Done (`lib/llm/`), text-only; no image input yet |
| Product catalogue (updated) | Done: `data/catalogue.json`, **63 products** (cleanser 12, treatment 32, moisturiser 10, sunscreen 9); **26 products have `image_url` values** (all absolute `https://` URLs) |
| Ingredient map and per-concern look-for/avoid lists (B2) | Done in `lib/ingredientMap.ts`; marked UNREVIEWED by the BA/HR/PM owners |
| Matching functions `candidates`, `score`, `pickByStep` (B3, SPEC §10 steps 3-5) | Done in `lib/recommend.ts`; called by the recommend service |
| Explanation guard | `lib/explanationGuard.ts` (B6) |
| Product images on recommendations page | `app/_components/ProductImage.tsx` exists; **currently showing generic SVG drawings for all products** because `productImageSrc` in `lib/recommendations.ts` accepts only in-app paths and all 26 catalogue `image_url` entries are absolute `https://` URLs. Active intent `261217-product-image-fix` addresses this. |
| Zod contract validation (PLAN A1: `lib/contract.ts`, `mocks/`) | Not started; zod is not a dependency |

## Business Rules

- Photos are stateless: processed in memory, never persisted to disk or a database.
- Product selection is deterministic rule-based code; the LLM writes explanations only for products already chosen.
- A medical disclaimer is always visible; a dermatologist referral banner appears when any concern is `severe` or `referral_flag` is true (the report page currently checks only `referral_flag`, see `code-quality-assessment.md`).
- Analysis JSON follows a fixed schema (SPEC.md §8) frozen after Tue noon.
- API keys live server-side only; never bundled into the frontend.
- No analytics on the upload page; consent text promises the photo is not stored and not used to train AI models, which holds only if the chosen vision provider's terms allow it (SPEC §16 open decision).

## About Us Content Intent (261217-about-us-content)

Request: replace the About Us text with supplied copy: an intro, "What DailyFace does" (three items), "Our mission", "Important note", "Your privacy" (points to "our Privacy Policy") and "Who we are". Text only, no application code or test change.

- The text is stored as data in `lib/pages.ts` and is marked as a draft for team review.
- Bullets and an inline link cannot be expressed in that data today (see `architecture.md`, Content Pages).
- The supplied maker sentence breaks one existing test (see `code-quality-assessment.md`, About Us text checks).
- The site has a page titled "Privacy", not "Privacy Policy". Its promise, taken from the consent notice, is that the photo is not stored; it says nothing about other data.

## Product Image Fix Intent (261217-product-image-fix — active)

Request: "Recommendations page is showing generic images. Need to show product images from updated catalogue.json file."

- Root cause: `productImageSrc` in `lib/recommendations.ts` enforces `IN_APP_PATH = /^\/(?![/\\])[^\s?]*$/`, which rejects all absolute `https://` URLs. The updated catalogue has 26 products with `https://` image URLs from 13 distinct brand/CDN hosts. All return `null` from `productImageSrc`, causing `ProductImage` to always render the generic SVG drawing.
- Secondary blocker: `next.config.ts` has no `images.remotePatterns`, which Next.js 16 requires to serve `next/image` from external hosts.
- Files to change: `lib/recommendations.ts` (extend `productImageSrc` to accept absolute `https://` URLs) and `next.config.ts` (add `images.remotePatterns` for the 13 hosts).
- No change needed in `data/catalogue.json`, `lib/catalogue.ts`, the route layer, or any service: `image_url` already flows correctly through to the card via `{ ...product, why }`.

## Real Analyze Endpoint Intent (261217-real-analyze-endpoint)

Since delivered (PR #13, seen in the git history at b1238a8; that code was not re-read). The text below and the "stub" row in the table above describe the state before it.

Request: PLAN A3 + A4 + A5 in one PR. Replace the stub `POST /api/analyze` with a real vision-model call (multipart parse of the photo, JSON-only prompt at temperature 0, validation against the frozen SPEC §8 contract, one retry, friendly `{error:{code,message}}`), add the 2 to 4 sentence `summary` written from the structured result only, and wire `photo_quality.usable=false` to the retake UI and API error states on the upload page.

- Acceptance sources: US-3 AC2 (show the returned reason and retake guidance), US-4 AC1-AC3 (always valid output, retry once then friendly error, under 20 s), US-5 AC3 (summary from the structured result only).
- Facts found: the retake branch and reason messages already exist on the upload page, but any API failure shows one generic message, the consent is cleared before the request so a retry sends the user back to `/consent`, and `df_analysis` is saved before the `usable` check. The vision provider and its data-retention terms are still an open decision (SPEC §16). Details in `api-documentation.md` and `architecture.md`.
- PLAN A3 lists A1 (contract and mocks) and A2 (env and keys) as dependencies; A2 landed with B4 (`.env.example`), A1 has not.

## Provider and Recommend API Intent (261216-provider-recommend-api, delivered)

Request (PLAN B4): `POST /api/recommend` plus a reusable server-only LLM provider layer, Gemini first and Groq as fallback, and replace the mock on the recommendations page with the real route. Since delivered (commits 163fd18, a80ea8f).

- Business rule it keeps: the code picks products (SPEC §10 steps 1 to 5, `lib/recommend.ts`); the LLM only writes the "why this suits you" sentence for products already chosen; `guardExplanation` post-checks that text (SPEC §13 T5); a template sentence is used when the LLM fails.
- Targets: recommendations in under 5 s (SPEC §12; the service deadline is 4.5 s); keys server-side only (SPEC §12, T8); errors as `{ "error": { "code", "message" } }` (SPEC §11).
- Closed the earlier gap: US-6 AC4 (no avoid-list ingredient) and AC5 (LLM text) were not met by the mock, which ignored the analysis.
- Provider choice for recommendations was an implementation decision of that intent; SPEC §16 open decision #2 concerns the vision provider and is still open.

## Recommendations Redesign Intent (261216-recommendations-redesign)

Request: redesign the recommendation page with a better UI, add product images if possible, and update the spec for any change made.

- SPEC US-6 AC5 lists what a card shows (name, brand, price, key ingredients, why). An image is not in that list, so adding one is a spec change.
- SPEC §9 already allows an optional `image_url` per product. The updated catalogue now supplies 26 `https://` image URLs. `app/_components/ProductImage.tsx` exists and shows either `next/image` or the generic drawing. The image is not yet displaying (see product-image-fix intent above).
- Real e-commerce links are out of scope (SPEC §3).
- The official brand palette is teal with an amber accent (`app/globals.css`).

## Product Recommendations Intent (261216-product-recommendations)

Delivered the page described above. Acceptance (SPEC US-6): tier choice Budget under 500, Mid 500 to 1,500, Premium above 1,500, default all tiers (AC1); 3 to 6 products grouped by step cleanser, treatment, moisturiser, sunscreen (AC2); only catalogue products, the LLM never adds any (AC3); nothing containing an avoid-list ingredient (AC4); each shows name, brand, price, key ingredients and a 1 to 2 sentence LLM "why" (AC5); sunscreen always recommended (AC6). AC4 and the LLM text were met only once B4 replaced the mock.

## Matching Rules (SPEC §10)

- Look-for and avoid ingredient lists come from the concern tables in `lib/ingredientMap.ts`; `fragrance` is added to avoid when a sensitivity flag is `redness` or `irritation`.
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

In scope: guided upload, skin analysis, report, rule-based recommendations, LLM explanations, consent, disclaimer, mobile-first.
Out of scope: user accounts, payments, real-time video, progress tracking, shade matching, custom ML model training, real e-commerce links.

## Responsive Spacing Intent (261216-responsive-spacing, historical)

Request: make the UI responsive and fix excess whitespace and gaps. Scope is visual layout only (header, footer, homepage, content pages, consent/guide/upload/report); no behaviour or copy change. Since delivered as the shared layout classes in `lib/site.ts` (see `architecture.md`, Layout and Spacing Structure).
