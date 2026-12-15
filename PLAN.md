# Daily Face — Task Pipeline (Tue Dec 15 → Fri Dec 18)

Source: SPEC.md. Importable version: [tasks.csv](tasks.csv) (one row per task).
Note: the Google Sheet was not readable (sign-in required), so columns are generic. Re-map to the sheet's columns if they differ.

## Already done (commit faeef00)
| Spec item | State |
|---|---|
| US-2 guided upload (guide page, file/camera input, ≤10 MB JPEG/PNG, resize to 1024px) | Done — front photo only; side photos deferred |
| US-3 AC1 face-count check (MediaPipe `FaceDetector`) + retake messages | Done |
| US-3 AC2 / US-5 partial: report page (type, severity badges, zones as text, derma banner, disclaimer) | Done against stub |
| `/api/analyze` | **Stub only** (hard-coded JSON, `?fail=quality`) |
| Unit tests (`qualityMessages`, `resizeImage`) | Done |

## Not started
US-1 consent · landing page (still create-next-app default) · zod contract · real vision analysis + retry · LLM summary · face-zone overlay · catalogue · matching rules · `/api/recommend` · LLM explanations · recommendations UI · budget filter · privacy/secrets checks · deploy · T1–T8 testing · pitch/demo · stretch US-7 routine.

## Team and ownership (by experience)
| Dev | Owns | Why |
|---|---|---|
| **Naveen** (lead) | Contract + real `/api/analyze` + integration + final calls | Critical path, riskiest (AI provider, prompt, validation, retry) |
| **Mahantha** | Matching engine + `/api/recommend` + LLM explanations | Pure logic, testable, second-highest risk |
| **Aravind** | Face-zone overlay (FaceLandmarker) + report polish | Hardest frontend piece (landmarks → zone polygons) |
| **Sivasankari** | Landing, consent, recommendations UI, budget filter, routine UI (stretch) | Well-defined UI against mock JSON |
| **Jayaprakash** | Catalogue data tooling, tests, deploy, privacy/secrets checks, demo assets | Scoped, low-coupling tasks; paired review from Naveen |

## Dependency rule
Everyone builds against `lib/contract.ts` + mock JSON (task A1). Nothing waits on the real AI.

## Tue Dec 15 (today) — contract, catalogue, unblock everyone
| ID | Task | Owner | Depends | Done when |
|---|---|---|---|---|
| A1 | `lib/contract.ts`: zod schema + TS types for section 8 (incl. `summary`), `mocks/analysis-*.json` (happy, severe, referral, sensitive, quality-fail) | Naveen | — | Schema tests pass; mocks validate. **Freeze Tue noon rule: no changes after** |
| A2 | Decide vision provider; confirm no-training/retention terms; add `.env.example`, server-only key | Naveen | — | Open decision #2 closed in SPEC §16 |
| B1 | `lib/catalogue.ts` types + `data/catalogue.json` skeleton (3 sample products) + `scripts/validate-catalogue.ts` (enums, tiers, every concern covered, ≥30 items) | Jayaprakash | A1 | Script fails on bad entries; BA/PM can fill data |
| B2 | Concern→ingredient map as `lib/ingredientMap.ts` (from §9, marked unreviewed) | Mahantha | A1 | Exported `lookFor`/`avoid` per concern |
| C1 | `/consent` page: three statements (US-1 AC1), required checkbox, Continue disabled until ticked; gate `/upload/guide` | Sivasankari | — | US-1 AC1–2 |
| C2 | Replace default landing page: value prop, CTA → consent, disclaimer | Sivasankari | C1 | No Next.js boilerplate left |
| D1 | Spike: MediaPipe `FaceLandmarker` loads in browser, returns 468 points on a test photo | Aravind | — | Demo on `/dev/landmarks` |
| E1 | Deploy to public URL (Vercel or equivalent), env vars set | Jayaprakash | — | Stub flow works on phone |
| P1 | Competitor scan (1 hr) → one differentiator; fill §16 | Naveen + PM | — | One line in SPEC |

## Wed Dec 16 — build core features in parallel, integrate at night
| ID | Task | Owner | Depends | Done when |
|---|---|---|---|---|
| A3 | Real `/api/analyze`: multipart parse, call vision model, JSON-only prompt (temp 0), zod-validate, retry once, friendly `{error:{code,message}}` (US-4) | Naveen | A1, A2 | Real photo returns valid contract; <20 s |
| A4 | LLM `summary` (2–4 sentences, from structured result only) in same endpoint | Naveen | A3 | US-5 AC3 |
| A5 | Wire `photo_quality.usable=false` → retake UI (US-3 AC2); handle API error states on upload page | Naveen | A3 | Manual T3 cases behave |
| B3 | Pure functions: `lookFor`, `avoid`, `candidates`, `score`, `pickByStep` per §10 (sunscreen always; treatment 1–2) | Mahantha | A1, B2 | `node --test` cases cover T4 |
| B4 | `/api/recommend`: validate input, run B3, call LLM for `why` (chosen products only), return `{products:[…why]}`; fallback `why` if LLM fails; error format | Mahantha | B3, B1 | <5 s; US-6 AC3–5 |
| B5 | Catalogue data: fill 30–50 real India products from BA/HR/PM sheet into JSON; run validator | Jayaprakash | B1 | Validator green; all tiers and concerns covered |
| B6 | Explanation guard: post-check that `why` only mentions the product's own ingredients (T5 helper) | Jayaprakash | B4 | Unit test with a bad LLM string |
| D2 | `FaceLandmarker` overlay: zone → landmark index sets (forehead, nose, cheeks, chin, under-eyes, t_zone); draw coloured polygons on user's photo (or diagram fallback) | Aravind | D1, A1 | US-5 AC2 using mock JSON |
| D3 | Report page: replace text zones with overlay, severity legend, mobile layout, keep disclaimer/banner | Aravind | D2 | Works for all 5 mocks |
| C3 | `/recommendations` page: budget tier selector (all/budget/mid/premium), grouped by step, product card (name, brand, price, ingredients, why), loading/error states, against mock `/api/recommend` | Sivasankari | A1 | US-6 AC1,2,5 |
| C4 | Report → Recommendations navigation; pass analysis via `sessionStorage` (existing pattern) | Sivasankari | C3 | Flow end-to-end on mocks |
| I1 | **Integration (night):** swap mocks for real APIs, fix contract mismatches, run full flow on deployed URL | Naveen + all | A3,B4,D3,C4 | One real photo → report → recs |
| S1 | *Stretch US-7:* `/api/routine` (rules assemble AM/PM from chosen products) + UI | Mahantha → Sivasankari | I1 green | Only if US-1–6 pass tonight |

## Thu Dec 17 — test, harden, package for submission
| ID | Task | Owner | Done when |
|---|---|---|---|
| T-A | T1 repeatability: same photo ×3, script logs skin_type + severities | Jayaprakash (script), Naveen (review) | Result recorded |
| T-B | T2 skin-tone spread with consented volunteers (Monk scale); log misses honestly | Sivasankari + volunteers | Table for pitch |
| T-C | T3 bad photos (dark/blurry/no face/two faces) | Aravind | No crash, correct messages |
| T-D | T4 rules tests, T5 explanation check | Mahantha | Automated, in `npm test` |
| T-E | T6 severe-acne image → derma banner | Aravind | Banner shown |
| T-F | T7 full flow on Android Chrome | Sivasankari | Pass or bug list |
| T-G | T8 secrets: no key in bundle/network tab; no photo written to disk/DB; no analytics on upload | Jayaprakash | Checklist signed |
| T-H | Fix bugs from T-A…T-G (triage at 11:00 sync) | Everyone, Naveen prioritises | No P1 open |
| T-I | Lint, build, README (run + env vars), update AIDLC log §15 (clean the duplicated table/§16 at bottom of SPEC) | Jayaprakash + Naveen | `npm run build` green |
| T-J | Persona, pitch deck, recorded backup demo (**Thu night submission**) | PM + Naveen, Sivasankari for screenshots | Submitted |

## Fri Dec 18 — present
Rehearse once in the morning on the deployed URL; fix only P1 bugs; presenters per §16 decision (suggest: Naveen problem+architecture/AIDLC, Mahantha rules-pick-AI-explains, Aravind live demo, Sivasankari persona+UX, Jayaprakash testing results).

## Cadence
One 30-min sync at a fixed time; async standup in channel. Branch per task (`feat/<ID>-slug`), PR reviewed by one other dev, Naveen merges to main. Mahantha reviews Aravind/Sivasankari UI-logic PRs; Naveen reviews the rest.

## Risks
1. Vision provider unresolved → A2 first thing today; if blocked, use stub + mocks and demo with canned JSON.
2. Catalogue data late → Jayaprakash starts with 3-item skeleton; B3/B4 tested on fixtures.
3. Landmark zones eat time → fallback to static face diagram (open decision #3).
4. Sheet not read → verify task IDs/columns against the Google Sheet.
