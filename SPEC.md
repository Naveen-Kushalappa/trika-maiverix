# Daily Face — Hackathon Build Spec

**Team:** Maverix · **Event:** Trika Hackathon, Dec 14–18, 2026
**Status:** Draft v1 (Mon Dec 14) · **Owner:** Naveen Kushalappa

> "AI drives. Maverix decides." Use this spec as the single source of truth for AIDLC.
> Each section below marked **[AIDLC input]** is meant to be fed to the AI at that stage.
> Each section marked **[Team decision]** must be decided by humans before the AI builds on it.

---

## 1. Problem

People don't understand their own skin, so they keep buying the wrong products.
Choosing skincare is guesswork: too many products, conflicting advice, ingredient lists nobody can read, and expert help is expensive.

## 2. Goal for Friday (definition of a win)

A user uploads a face photo and, in under a minute, sees:

1. **A skin report** — skin type, visible concerns with severity, highlighted face zones, explained in plain language.
2. **Product recommendations** — products that match those concerns, across budget tiers, each with a short reason why it fits.

Everything else is out of scope unless the core flow is done and tested by Wednesday night.

## 3. Scope

| In scope (build for real) | Out of scope (mock or "future" slide) |
|---|---|
| Guided photo upload: 1 required front photo, up to 2 optional side photos | Full 5-angle capture |
| Skin analysis with an off-the-shelf vision AI model | Training custom CNN / vision-transformer models |
| Visual skin report with face zones highlighted | Precise numeric skin score |
| Rule-based product matching from a curated catalogue | Shade matching (foundation, concealer, lipstick) |
| LLM-written explanation for each recommendation | Chat assistant, RAG over a knowledge base |
| Medical disclaimer and "see a dermatologist" triggers | Progress tracking over time (show a mocked screen at most) |
| Consent screen and no-storage-by-default for photos | User accounts, login, payments |
| **Stretch:** AM/PM routine generated from the analysis | Real e-commerce links / affiliate integration |

## 4. Primary persona

**Priya, 26, skincare beginner, Bengaluru.** Has oily skin with occasional breakouts, has wasted money on products influencers recommended, shops online, budget-conscious. Wants to know "what is my skin, and what should I actually buy?"

(Other segments from the original plan — men's grooming, cosmetic shoppers, brands — go on the "future" slide.)

## 5. User flow

```
Landing ─► Consent ─► Photo guidance ─► Upload/capture ─► Analysing… ─► Skin report ─► Recommendations
                                              │
                                              └─► Photo quality check fails ─► Retake guidance
```

## 6. User stories and acceptance criteria  **[AIDLC input: requirements]**

### US-1 Consent
As a user, I want to know how my photo is used before I upload it.
- AC1: Before upload, a screen states: the photo is used only for analysis, is not stored after the session unless the user opts in, and this is cosmetic guidance, not medical advice.
- AC2: The user must tick an "I agree" checkbox to continue.

### US-2 Guided photo upload
As a user, I want clear guidance so my photo gives a good result.
- AC1: Guidance shows: face the light (window/daylight), no filters, no makeup, hair off face, face centred.
- AC2: User can capture via camera or upload a file (JPEG/PNG, max 10 MB).
- AC3: Front photo required; left and right side photos optional. *Side photos are not part of this release; only the front photo is taken.*
- AC4: Images are resized client-side to max 1024 px on the long edge before upload.

### US-3 Photo quality check
As a user, I want to know if my photo is unusable before waiting for analysis.
- AC1: If no face is detected, or more than one face is detected, show a retake message.
- AC2: If the analysis returns `photo_quality.usable = false`, show the returned reason and retake guidance.
- AC3: If the photo has a filter but the face can still be read (`photo_quality.usable = true` with reason `filter_detected`), the upload page shows a warning, "Your photo seems to have a filter, so these results may vary. For the best results, use a photo without filters.", with a "Continue to report" button that opens the full report and a "Choose another photo" link. A filter that hides the face gives the retake message.

### US-4 Skin analysis
As the system, I need the analysis to return structured data so the report and recommendations can use it.
- AC1: Analysis output always validates against the contract in section 8. Invalid output is retried once, then shows a friendly error.
- AC2: Only the fixed categories in section 8 are allowed.
- AC3: Analysis completes in under 20 seconds for a front photo.

### US-5 Skin report
As a user, I want to understand my skin in plain language.
- AC1: Shows skin type, each concern with severity (mild / moderate / severe), and the face zones affected.
- AC2: A face diagram (or the user's photo with a landmark overlay) colours each affected zone by severity. *Deferred, not built in this release: the affected zones are listed as text beside each severity pill (see section 16).*
- AC3: A 2–4 sentence plain-language summary written by the LLM from the structured result only.
- AC4: If any concern is `severe`, or `referral_flag` is true, a visible banner says: "Some signs may need a professional opinion. Please consider seeing a dermatologist."
- AC5: A disclaimer is always visible: "Daily Face only gives cosmetic guidance, not medical diagnosis."

### US-6 Product recommendations
As a user, I want products that fit my skin, at a price I can afford.
- AC1: User can choose a budget tier: Budget (under ₹500), Mid (₹500–1,500), Premium (above ₹1,500). Default: show all tiers.
- AC2: Shows 3–6 products, grouped by step (cleanser, treatment/serum, moisturiser, sunscreen).
- AC3: Every recommended product exists in the curated catalogue. The LLM never adds products.
- AC4: No product containing an ingredient on the user's "avoid" list is shown.
- AC5: Each product shows: a picture (a photo, or a drawing of the product type when there is no photo; section 9), name, brand, price, key ingredients, and a 1–2 sentence "why this suits you" written by the LLM.
- AC6: Sunscreen is always recommended.

### US-7 (Stretch) AM/PM routine
- AC1: Morning and night steps, using only the recommended products.
- AC2: Built only if US-1 to US-6 pass by Wednesday night.

## 7. Architecture  **[AIDLC input: design]**

```
┌──────────────────────┐      ┌─────────────────────────────┐
│  Web app (frontend)  │      │  Backend API                │
│  - consent, upload   │─────►│  POST /api/analyze          │──► Vision AI model
│  - face landmarks    │      │  POST /api/recommend        │──► Matching rules (code)
│  - report UI         │◄─────│                             │──► LLM (explanations only)
│  - recommendations   │      │  catalogue.json (static)    │
└──────────────────────┘      └─────────────────────────────┘
```

Design principles:
- **Structured contract first.** The analysis returns JSON in a fixed schema (section 8). Frontend, analysis and recommendations are built in parallel against it.
- **Rules pick, AI explains.** Product selection is deterministic code. The LLM only writes explanations for products already chosen.
- **Zones come from landmarks, not the model.** Face zones are drawn with a face-landmark library (e.g. MediaPipe Face Mesh in the browser). The vision model only reports *which* zones have *which* concerns.
- **Stateless by default.** Photos are processed in memory and not persisted.

**[Team decision] Tech stack** — suggested default, change if the team prefers:
- Frontend: React / Next.js, TypeScript
- Backend: Next.js API routes (one deployable) or a small Node/Python service
- AI: a vision-capable LLM API for analysis + the same or a smaller LLM for explanations
- Face landmarks: MediaPipe Face Mesh (browser)
- Catalogue: a JSON file in the repo
- Hosting: any platform that gives a public URL for the demo

## 8. Data contract — skin analysis  **[Agree Tue morning; do not change after Tue noon]**

```json
{
  "photo_quality": {
    "usable": true,
    "reason": null
  },
  "skin_type": "combination",
  "concerns": [
    { "type": "acne", "severity": "mild", "zones": ["chin", "forehead"] },
    { "type": "dark_spots", "severity": "moderate", "zones": ["left_cheek", "right_cheek"] }
  ],
  "sensitivity_flags": ["redness"],
  "referral_flag": false,
  "confidence": "medium"
}
```

Allowed values:

| Field | Values |
|---|---|
| `skin_type` | `oily`, `dry`, `combination`, `normal` |
| `concerns[].type` | `acne`, `dark_spots`, `pigmentation`, `enlarged_pores`, `dryness`, `oiliness`, `fine_lines`, `redness`, `dark_circles` |
| `concerns[].severity` | `mild`, `moderate`, `severe` |
| `concerns[].zones` | `forehead`, `nose`, `left_cheek`, `right_cheek`, `chin`, `under_eyes`, `t_zone` |
| `sensitivity_flags` | `redness`, `irritation`, `none` |
| `confidence` | `low`, `medium`, `high` |
| `photo_quality.reason` | `null`, `too_dark`, `blurry`, `face_not_visible`, `multiple_faces`, `filter_detected` |

Prompting rules for the analysis call:
- Ask for JSON only, matching the schema; validate with a schema library (e.g. zod / Pydantic).
- Use temperature 0 (or the lowest available) to reduce run-to-run variation.
- Instruct the model to report only clearly visible signs and to set `referral_flag: true` for anything that looks unusual (e.g. lesions, rashes, infection).

## 9. Product catalogue  **[Owner: BA / HR / PM · Due Tue evening]**

30–50 real products available in India, covering every concern in section 8 and all three budget tiers.

```json
{
  "id": "p001",
  "name": "Example Salicylic Face Wash",
  "brand": "Example Brand",
  "step": "cleanser",
  "price_inr": 349,
  "tier": "budget",
  "skin_types": ["oily", "combination"],
  "key_ingredients": ["salicylic_acid", "niacinamide"],
  "all_ingredients": ["..."],
  "targets": ["acne", "oiliness", "enlarged_pores"],
  "fragrance_free": true,
  "image_url": "optional"
}
```

`step` values: `cleanser`, `treatment`, `moisturiser`, `sunscreen`.

`image_url` is optional. It holds the path of a photo inside the app, with no spaces or `?`, for example `/products/c003.webp` for the file `public/products/c003.webp`. When it is missing, is an address on another website, or the photo fails to load, the page shows a drawing for the product's `step` instead.

### Concern → ingredient map

| Concern | Look for | Avoid / use with care |
|---|---|---|
| acne | salicylic acid, niacinamide, benzoyl peroxide, adapalene* | heavy oils, comedogenic ingredients |
| oiliness / enlarged pores | niacinamide, salicylic acid, clay | heavy creams |
| dark spots / pigmentation | niacinamide, vitamin C, alpha arbutin, azelaic acid | — |
| dryness | hyaluronic acid, ceramides, glycerin | alcohol-heavy formulas |
| fine lines | retinol, peptides | (avoid strong actives if sensitive) |
| redness / sensitivity | centella, ceramides, panthenol | fragrance, strong acids, high-strength retinol |
| dark circles | caffeine, vitamin C | — |

*Prescription-strength items are excluded from the catalogue.
**The non-technical owners should verify this map from reliable sources and adjust it — this is a starting point, not a reviewed reference.**

## 10. Recommendation logic  **[AIDLC input: implementation]**

```
input: analysis (section 8), budget_tier (optional)

1. look_for  = union of "look for" ingredients for each concern
2. avoid     = union of "avoid" ingredients for each concern
               + fragrance (if sensitivity_flags contains redness/irritation)
3. candidates = catalogue products where
                 skin_types includes analysis.skin_type
                 AND no all_ingredients item in avoid
                 AND (budget_tier is empty OR tier == budget_tier)
4. score each candidate:
                 +3 per concern in targets, weighted by severity (mild 1, moderate 2, severe 3)
                 +1 per key_ingredient in look_for
5. pick the top product per step: treatment (top 1–2), cleanser, moisturiser, sunscreen (always)
6. send ONLY the chosen products + analysis to the LLM to write "why this suits you" text
7. return products + explanations
```

Unit-testable: steps 1–5 are pure functions with no AI involved.

## 11. API

| Method | Path | Request | Response |
|---|---|---|---|
| POST | `/api/analyze` | multipart: `front` (required), `left`, `right` (optional) | Section 8 JSON + `summary` (string) |
| POST | `/api/recommend` | `{ analysis, budget_tier? }` | `{ products: [{ ...catalogueItem, why: string, outside_budget: boolean }] }` |

Errors use `{ "error": { "code": "...", "message": "..." } }`.

## 12. Non-functional requirements

- **Privacy:** photos are never written to disk or a database; no third-party analytics on the upload page. Consent captured before upload (in line with India's DPDP Act principles). Check that the chosen AI provider's API terms don't retain images for training.
- **Safety:** disclaimer always visible; dermatologist banner on `severe` / `referral_flag`.
- **Performance:** analysis < 20 s; recommendations < 5 s.
- **Mobile-first:** works on a mid-range Android phone in Chrome.
- **Secrets:** API keys only in server-side environment variables, never in the frontend bundle or the repo.

## 13. Test plan  **[Owner: QA + volunteers · Thu]**

| # | Test | Pass condition |
|---|---|---|
| T1 | Same photo analysed 3 times | `skin_type` identical; severities differ by at most one level |
| T2 | Photos across a range of skin tones (Monk scale, consented volunteers) | Results judged reasonable by the volunteer; record misses honestly for the pitch |
| T3 | Dark / blurry / no-face / two-face photos | Correct retake message, no crash |
| T4 | Recommendation rules | No product with an avoided ingredient; sunscreen always present; respects budget tier |
| T5 | LLM explanations | Mention only products and ingredients that are actually in the catalogue entry |
| T6 | Severe acne test image | Dermatologist banner appears |
| T7 | Mobile | Full flow works on an Android phone |
| T8 | Secrets | No API key visible in browser dev tools / network tab |

## 14. Workstreams and timeline

| Workstream | Owner | Ready by |
|---|---|---|
| Agree data contract (section 8) | Whole team, 30-min call | **Tue 11:00** |
| Product catalogue + ingredient map | BA / HR / PM | Tue evening |
| Upload, consent, report UI (against mock JSON) | Dev A | Wed |
| `/api/analyze` returning the contract | Dev B | Wed |
| Matching rules + `/api/recommend` + explanations | Dev C | Wed |
| Face-zone overlay | Dev A or D | Wed |
| Integration + end-to-end run | Devs | Wed night |
| Testing (section 13) | QA + volunteers | Thu |
| Persona, pitch deck, recorded backup demo | PM + anyone free | **Thu night** (submission) |
| Presentation | Whole team | Fri Dec 18 |

Daily: one 30-min team sync at a fixed time + async standup in the team channel.

## 15. AIDLC log  **[Fill in as you go — this is your closing slide]**

Record where AI drove and where Maverix decided. One line per decision.

| Stage | What AI produced | What the team decided / changed | Why |
|---|---|---|---|
| Requirements | Face detection client-side only; native `<input>` for camera; front photo only; inline error on retry; `/upload/guide` → `/upload` separate pages; check runs on submit | Side photos deferred (stretch); front-only for hackathon speed | Reduces scope to what's shippable by Wed |
| Requirements | MediaPipe Tasks Vision (`FaceDetector`) for face count check | Use `FaceDetector` not `FaceLandmarker` for quality gate (lighter); `FaceLandmarker` deferred to zone-overlay workstream | FaceLandmarker is heavier and not needed until US-5 |
| Design | 4-file structure: `lib/resizeImage`, `lib/qualityMessages`, `lib/faceCheck`, pages; upload state machine; stub `/api/analyze` | POST to `/api/analyze` immediately (not store-and-navigate); navigate to `/report` on success | Keeps the upload page owning the full submission flow |
| Design | Use `FaceDetector` from `@mediapipe/tasks-vision`, lazy-loaded on submit | Approved; CDN model load accepted for hackathon | Avoids bundling ~8 MB WASM at build time |
| Code | Stub `/api/analyze` returning section 8 JSON; `?fail=quality` param for error case | Approved as-is | Lets full flow run before real AI endpoint exists |
| Code | `sessionStorage` to pass analysis to `/report` | Approved; stateless by default per spec | No URL length limits, no server state needed |
| Code | Dark mode: inverted primary buttons (white on dark bg), tinted severity badges | Approved | System dark theme was broken without it |
| Tests | `node:test` + `--experimental-transform-types`; zero new dependencies | Approved; T3 (bad photos) stays manual on Thursday | Node 22 ships the test runner; no framework needed for 12 assertions |
| Code (B2) | `lib/ingredientMap.ts`: 34 ingredient IDs, name lookup with synonym table, look-for/avoid tables for the nine concerns, `lookFor()`/`avoid()`; 22 tests written first | Approved; lists marked unreviewed until BA/HR/PM verify them; `peptide_complex` and `shea_butter` synonyms left for the owners; ESLint now ignores `.claude/` and `aidlc/` so lint passes | One shared ingredient vocabulary lets B3 match catalogue names to the rules without silent misses |
| Code (B3) | `lib/recommend.ts`: `candidates`, `score`, `pickByStep` per §10 steps 3 to 5; 15 tests written first, including T4 on the real catalogue | Approved; ties go to the cheaper product, then the smaller id; a second treatment only for a different concern; an empty budget tier falls back to other tiers with `outside_budget: true`; products with `fragrance_free: false` are dropped when fragrance is avoided; built with the lighter `express` AI-DLC scope instead of `mvp` (a pure module, no reviewer passes) | Deterministic, unit-tested selection keeps unsafe products out; the express scope was enough for one pure function module |
| Code (C3, C4) | `/recommendations` page with a budget selector (All, Budget, Mid, Premium), cards grouped by step, running on a mock `getRecommendations` built from real catalogue products; 14 tests written after the code | Page only, against a mock (picking rules B3 and route B4 stay with their owners); a step with no product in the tier shows "No product in this budget", and sunscreen falls back to the nearest tier with its real price band | The page can ship and be demoed before B3 and B4 exist, and swapping the mock for the real route changes one function |
| Code (US-6 redesign) | `/recommendations` redesigned as four numbered steps with wide product rows, a drawing per product type, and the teal and amber brand colours; 5 tests written after the code | Drawings now, and a real photo replaces one when `image_url` holds a path inside the app; pictures from other websites are never loaded; README and project rules corrected from black to teal | The photos belong to the brands, so none were copied, and loading pictures only from the app keeps visits private |
| Code (B4) | `POST /api/recommend` and a server-only provider layer: B3 picks the products, then Gemini, then Groq, then template sentences write the `why` text; input cleaning, sentence checks, an in-memory cache, a daily call cap and a kill switch; `/recommendations` now calls the real route and the mock is gone; tests written first for the pure logic | 600-token output cap; no per-IP limit; in-memory cache and cap (best effort per server instance); `outside_budget` added to the §11 response; an empty step now reads "No safe product found for this step"; a live run found Gemini 3.8 Flash rejects thinking level minimal, so the route sends low | A product list never depends on an AI, and a failing, slow or capped provider cannot break the page; the cap and kill switch bound spend, and the Google spend cap is the hard limit |
| Code (A3, A4, A5) | Real `POST /api/analyze` replacing the stub: the photo goes to Gemini vision, then Groq, a strict §8 validator checks the answer, the summary comes from the same call with sentence and claim checks and a template fallback, a separate daily analysis cap, a retake and retry flow on the upload page, and a report page that shows the AI result first with the browser face analysis as a fallback; tests written first for the pure logic | Summary written in the same photo call (one call, not two); consent is kept until an analysis succeeds, so a failed try can be resent without the consent page; analysis cap of 150 calls per UTC day, separate from the recommendation cap; photo limit of 4 MB; the report lists Skin color, Acne, Pores, Dark spots, Redness and Swellness, filled by the AI result, with "None detected" for a concern the AI did not find and the browser analysis only for skin color and swellness (or for everything when there is no AI result), and a public flag `NEXT_PUBLIC_REPORT_SOURCE=browser` puts the browser analysis first instead; the §8 contract is unchanged | One call keeps the wait under 20 seconds and halves the cost; a bad or failing provider can never put an invented analysis in front of the user; the cap and the Google spend cap bound spend |
| Code (report edit and allergies) | An "Edit details and allergies" panel on the report page (skin type, wrong concerns, a closed list of 15 allergy ingredients) saved in `sessionStorage` `df_edits`, applied on the recommendations page, and an optional top-level `allergies` list on `/api/recommend` that removes products containing a flagged ingredient; rules tests written first | A closed list, not free text; the §8 contract is unchanged; allergies are not sent to the model and are part of the cache key | Skin type from one photo is unreliable, and a flagged ingredient must never be recommended |
| Code (US-7) | Rules-based AM/PM routine built from the recommended products in `lib/routine.ts`, and a routine section on the recommendations page; 7 tests written first | The routine is made by rules, not AI, because morning versus night is a safety call; the owner overrode the stretch rule and started US-7 now | US-7 AC1 needs only the products already shown, and a rule is testable and free |
| Code (About Us) | The About Us text in `lib/pages.ts` replaced with the supplied copy, and its test updated to check the exact text; `ContentPage` can show a bulleted or numbered list and one link per section | The supplied copy was revised once; "share it" became "share it publicly or with other users", the consent notice's wording; "Privacy first" links to `/privacy` and the contact address opens an email | Photos go to the AI provider for analysis, so "not shared" without a limit would be untrue; the other pages stay the same |
| Code (US-3 filter warning) | A photo with a filter is analysed instead of refused: the prompt asks for a full result with reason `filter_detected`, the validator keeps that reason, and the upload page shows an amber warning with a "Continue to report" button and a "Choose another photo" link; 3 tests added and 2 changed, after the code | The warning is on the upload page, before the report, with the text in US-3 AC3; a filter that hides the face still asks for a new photo; the §8 contract is unchanged | A person with a filtered photo still gets a report, and knows before reading it that the results may vary |
| Code (browser-only mode) | With `NEXT_PUBLIC_REPORT_SOURCE=browser` the upload page skips `/api/analyze` and stores an analysis built from the MediaPipe result in the section 8 shape (`lib/browserAnalysis.ts`: pores to `enlarged_pores`, redness to the `redness` flag, severe acne to `referral_flag`, no summary); the vision model runs only when that result is missing or unusable | Owner asked for it to save AI usage; the existing flag is reused, section 8 is unchanged, and no model judges photo quality in this mode (only the no-face and two-face checks run); done as a plain commit without AI-DLC | The vision call is the main cost; the browser analysis is lower quality but free |
| Code (product links) | A "Where to buy" link on each product card to a Google search built in the browser from brand + name + "buy" by `lib/productLinks.ts`, opening in a new tab with `noopener noreferrer` and no user data | A plain search link, not a retailer or affiliate integration (a SPEC non-goal); the word "buy" added to bias results towards shops; the recommend response is unchanged | Users want to see where to buy a product right after clicking on it |
| Code (demo load readiness) | More time for Gemini on `/api/recommend` (5.8 s of a 6.5 s deadline, Groq stays the backup; the owner accepted a recommendation window up to 6.5 s, a deliberate step over the SPEC section 7 target of under 5 s, for the demo); one extra Gemini attempt on `/api/analyze` when Gemini and Groq both failed and at least 6 s remain (at most three provider calls per photo); the browser-side MediaPipe analysis as the last backup when the photo analysis fails (non-photo errors only); explicit Vercel `maxDuration` on both routes; demo-sized default daily caps (1,000 recommend, 400 analyze); `scripts/load-test.mjs` for 50 concurrent users | Groq (about 10 requests a minute) is never relied on for load; the counters are per server instance and the Google spend cap is the hard backstop | About 50 people use the demo at once and a provider failure must degrade, not error |
| Spec update (section 16, US-2 AC3, US-5 AC2 and AC4) | The report banner now follows US-5 AC4 (any `severe` concern or `referral_flag`); open decisions closed; the zone diagram and side photos are recorded as deferred | The owner chose the differentiator (brand-neutral, ingredient-based recommendations across many shops); a diagram and side photos are not built for this release, so the spec now says so instead of promising them; the banner was fixed in code to match the spec | A judge should find the spec and the build saying the same thing; section 16 was duplicated and had a broken table fragment, now removed |

## 16. Open decisions

- [x] Tech stack (section 7): Next.js 16 / TypeScript / Tailwind v4
- [x] Which vision AI provider/model: Gemini first, Groq as fallback (paid Gemini account). Groq allows only about 10 requests a minute, so it is a backup and never carries load. If both fail on the photo, the on-device MediaPipe analysis takes over. Groq's data-retention terms and image support are confirmed in the live check before Groq sees a photo.
- [x] Face diagram vs overlay on the user's own photo for the report: **neither in this build.** The report lists the affected zones as text beside each severity pill (US-5 AC1); the coloured zone diagram of US-5 AC2 is deferred.
- [x] Our one differentiator vs existing skin-analysis apps (decided by the owner on 17 Dec): **brand-neutral, ingredient-based recommendations.** Products are chosen from the whole catalogue by ingredients and the user's concerns and allergies only, never by brand, and the user can look each product up across many shops (a search link, not one retailer) instead of being tied to a single site.
- [ ] Who presents which part on Friday: to be filled in by the team before the demo.
