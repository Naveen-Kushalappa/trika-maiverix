# Daily Face

Upload a face photo, get a plain-language skin report and product recommendations that fit it.
Team Maverix · Trika Hackathon, Dec 14–18, 2026. Full requirements: [SPEC.md](SPEC.md). Task plan and owners: [PLAN.md](PLAN.md) / [tasks.csv](tasks.csv).

Stack: Next.js 16 (App Router), TypeScript, Tailwind v4, MediaPipe Tasks Vision. Read `node_modules/next/dist/docs/` before writing Next.js code — this version differs from older releases (see [AGENTS.md](AGENTS.md)).

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # node:test, no framework
npm run lint
npm run build
```

Secrets (AI provider keys) go in `.env.local` (gitignored), read only in server code. Never import them into client components or commit them.

**AI providers.** `POST /api/recommend` asks Gemini first, then Groq, and falls back to template sentences, so it always answers. The provider layer reads eight variables, listed with empty values in `.env.example`: `GEMINI_API_KEY`, `GROQ_API_KEY`, `GEMINI_MODEL`, `GROQ_MODEL`, `LLM_MAX_OUTPUT_TOKENS`, `LLM_DAILY_CALL_CAP`, `LLM_ANALYZE_DAILY_CAP` and `LLM_DISABLED`. The keys are server-only: never prefix them with `NEXT_PUBLIC_`. The daily cap and cache live in server memory, so they are a best-effort guard, not a hard limit. Before the demo, check that the Google spend cap and the prepaid balance are set; `LLM_DISABLED=1` is the kill switch and makes every answer use the template sentences. The route logs no request data, but the host's own logs may record caller IP addresses. Display flag: `NEXT_PUBLIC_REPORT_SOURCE=browser` makes the report page show the browser-side face analysis before the AI result, and the upload page skip the vision model altogether: the analysis is built from the browser-side result (no AI summary), and the model is only the backup when that result is missing or unusable; unset (or any other value) shows the AI result first. It is public and not a secret, and a change needs a rebuild.

**Photo analysis.** `POST /api/analyze` sends the photo to Gemini first, then Groq (vision input), to be analysed; the app never stores the photo. It has its own daily cap, `LLM_ANALYZE_DAILY_CAP` (400 per UTC day, counted per provider call, held in server memory), separate from the recommendation cap, and `LLM_DISABLED=1` stops photo analysis too (the page then shows a friendly "try again later" message, since there is no template for a photo). The vision model names and Groq's image support are checked in the live check before the demo.

## Where things live

| Path | What |
|---|---|
| `app/` | Pages (`upload`, `upload/guide`, `consent`, `report`, `recommendations`, plus `about`, `faq`, `privacy`, `terms`, `disclaimer`), shared UI in `app/_components/`, and API routes (`api/analyze`, `api/recommend`) |
| `lib/` | Pure helpers: analysis (`analyzeService`, `analyzePrompt`, `browserAnalysis`, `faceCheck`), recommendations (`recommend`, `ingredientMap`, `catalogue`), the provider layer (`lib/llm/`: Gemini, Groq, budget, cache), consent, camera capture and image resizing |
| `data/` | Product catalogue (`catalogue.json`); check it with `npm run validate:catalogue` |
| `scripts/` | `load-test.mjs` (see Demo load and limits) and `run-tests.mjs` |
| `__tests__/` | Unit tests, one `*.test.ts` per lib module |
| `SPEC.md` | Source of truth: user stories (§6), data contract (§8), recommendation rules (§10) |
| `aidlc/` | AI-DLC records: state, audit trail, per-stage artifacts |
| `.claude/` | AI-DLC engine (skills, agents, hooks, scopes) — don't hand-edit |

## Building a feature (AI-DLC)

We build features with the AWS [AI-DLC workflow](https://github.com/awslabs/aidlc-workflows). AI drives; a human approves every gate.

1. **Pick a task** from [PLAN.md](PLAN.md) (e.g. `B3`) and tell the team in the channel. Check the user story's acceptance criteria in SPEC.md §6.
2. **Start the workflow** in Claude Code from the repo root:
   ```
   /aidlc <describe the feature, name the user story and task ID>
   ```
   It proposes a plan (scope). For hackathon work use **`mvp`** (skips operations) unless told otherwise; `/aidlc compose "<task>"` suggests a tailored plan. Existing code means brownfield — it will scan the repo first.
3. **Answer the questions and approve each gate.** Stages ask questions in `*-questions.md` files and stop for Approve / Request Changes. Read what you approve; do not click through. A gate needs a real human message.
4. **Code generation** writes to `app/`, `lib/`, `__tests__/` as normal source. Review the diff yourself before the final gate.
5. **Check locally:** `npm test && npm run lint && npm run build` must pass.
6. **Commit the AI-DLC records too** (`aidlc/` state, audit, stage artifacts) — they feed our closing slide. Do not commit `aidlc/.aidlc-engine/`.
7. **Update SPEC.md §15** (AIDLC log) with one line: what AI produced, what we decided or changed, why. Tick settled items in §16.
8. Branch `feat/<task-id>-<slug>`, open a PR, get one review, Naveen merges.

Useful commands: `/aidlc --status` (progress), `/aidlc --doctor` (health check), `/aidlc --stage <name>` (jump to a stage), `/aidlc intent list`. For several devs on one feature: `/aidlc unit status` shows claimable Units and `/aidlc --claim <unit>` claims one so two people don't build the same thing.

## Project rules

- **Contract first.** The analysis JSON in SPEC.md §8 is frozen after Tue noon. Build UI and recommendations against mock JSON, not the live model.
- **Rules pick, AI explains.** Product selection is deterministic, unit-tested code. The LLM only writes explanations for products already chosen.
- **Stateless and private.** Photos are processed in memory on the server, never written to disk or a database. The browser keeps the latest result and photo in `sessionStorage` only so the report can show them; it is cleared when a new photo is sent, and consent is asked again for each photo. No analytics on the upload page.
- **Disclaimer always visible**, derma banner on `severe` or `referral_flag`.
- **No extras.** Implement the story's acceptance criteria, nothing more. Stretch work (US-7) starts only after US-1–6 pass.
- **Style with Tailwind, everyone.** Use Tailwind v4 classes in `className` for all UI. No CSS modules, styled-components, other UI/CSS libraries, or inline `style={{…}}` (except values only known at runtime, such as overlay coordinates).
  - Config lives in [app/globals.css](app/globals.css) (`@theme inline`); v4 needs no `tailwind.config` file. Our brand colour is teal, from the official brand guide: `bg-brand` with `text-brand-foreground` on it (both change in dark mode), and `bg-brand-soft` for a light teal tint. Amber (`accent`, `accent-soft`) is the accent, for warnings only. Add shared colours there and use them by name, not as hex codes in components.
  - Write class names in full: `bg-${colour}-100` is not picked up. Add `dark:` variants, and start from the phone layout, then `sm:` / `lg:`.
  - Reuse the shared layout classes in [lib/site.ts](lib/site.ts) (`PAGE_MAIN_CLASS`, `CARD_MAIN_CLASS`, `CARD_CLASS`) for new pages.
- **Tests:** pure logic gets a `node:test` file in `__tests__/`. Photo-quality cases (T3) stay manual; see SPEC.md §13.
- Conventional Commits (`feat(us-6): …`), small PRs.

## Demo load and limits

About 50 people use the demo at the same time, and a provider failure must degrade the answer, not break the page.

**What runs when**

- Recommendations (`POST /api/recommend`): Gemini gets up to 5.8 s; if it fails or is slower, Groq is the backup with the time left of the 6.5 s deadline; if both fail, the template sentences answer. The products are always chosen by our own code, so the page always gets a list.
- Photo analysis (`POST /api/analyze`): Gemini, then Groq; if both fail and at least 6 s of the 18 s deadline remain, Gemini gets one more try (at most three provider calls per photo, each counted against the daily cap; an unusable-photo answer is never retried; with only one key the rule stays at two attempts). If all of that fails (a server error, rate limiting, a network failure or a timeout) the upload page falls back to the browser-side MediaPipe analysis and opens the report. A problem with the photo itself (unusable photo, wrong type, too large) is never replaced this way: the user is asked for another photo.

**Limits and the variables that change them**

| What | Default | Change with |
|---|---|---|
| Recommendation provider calls per UTC day | 1,000 | `LLM_DAILY_CALL_CAP` |
| Photo-analysis provider calls per UTC day | 400 | `LLM_ANALYZE_DAILY_CAP` |
| Most tokens per provider call | 600 | `LLM_MAX_OUTPUT_TOKENS` (200 to 1200) |
| Kill switch (all provider calls off) | off | `LLM_DISABLED=1` |
| Vercel time limit, `app/api/recommend/route.ts` | 10 s (`maxDuration`) | edit the route |
| Vercel time limit, `app/api/analyze/route.ts` | 30 s (`maxDuration`) | edit the route |

- The counters and the cache live in server memory, so on Vercel they are **per server instance**: several instances each count on their own. The Google spend cap is the hard backstop, not these counters.
- Groq allows only about 10 requests a minute, so it is a backup only and is never relied on for load.
- Changing a variable on Vercel needs a redeploy; so does any `NEXT_PUBLIC_` flag, because it is read at build time.

**Run the load test** (50 people at once; exit code 1 on FAIL, 2 on wrong usage):

```bash
# local: build once, start the production server, then run the test from another terminal
npm run build && npm start                      # http://localhost:3000
node scripts/load-test.mjs http://localhost:3000 --route both --users 50

# the deployed demo (the day before)
node scripts/load-test.mjs https://<your-demo-url> --route both --users 50
```

Options: `--users <n>` (default 50), `--route recommend|analyze|both` (default both), `--photo <path>` (a real JPEG or PNG for the analysis; without it the script sends a built-in 1x1 PNG, which the model will probably call unusable, a valid 200 "retake" answer that still exercises the route). It prints the status counts and min, p50, p95 and max time per route, and fails on any 5xx, any network error, or a 95th percentile over 7 s (recommend, the route's 6.5 s deadline plus overhead) or 20 s (analyze). It needs no key and prints none; the server it targets uses its own keys, and every request is a real provider call.

**Demo checklist**

- The Google spend cap and the prepaid balance are set.
- `GEMINI_API_KEY` and `GROQ_API_KEY` are set on Vercel for Production and Preview.
- `LLM_DISABLED=1` is the kill switch: set it on Vercel and redeploy if the providers misbehave during the demo.
- Run the load test against the deployed URL the day before.
- Redeploy after changing any `NEXT_PUBLIC_` flag (for example `NEXT_PUBLIC_REPORT_SOURCE`).

## Deploy

Public URL is required for the demo. Set the same env vars on the host as in `.env.local`. Never expose server keys to the browser bundle (test T8).
