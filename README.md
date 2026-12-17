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

**AI providers.** `POST /api/recommend` asks Gemini first, then Groq, and falls back to template sentences, so it always answers. It reads seven variables, listed with empty values in `.env.example`: `GEMINI_API_KEY`, `GROQ_API_KEY`, `GEMINI_MODEL`, `GROQ_MODEL`, `LLM_MAX_OUTPUT_TOKENS`, `LLM_DAILY_CALL_CAP` and `LLM_DISABLED`. The keys are server-only: never prefix them with `NEXT_PUBLIC_`. The daily cap and cache live in server memory, so they are a best-effort guard, not a hard limit. Before the demo, check that the Google spend cap and the prepaid balance are set; `LLM_DISABLED=1` is the kill switch and makes every answer use the template sentences. The route logs no request data, but the host's own logs may record caller IP addresses. Display flag: `NEXT_PUBLIC_REPORT_SOURCE=browser` makes the report page show the browser-side face analysis before the AI result, and the upload page skip the vision model altogether: the analysis is built from the browser-side result (no AI summary), and the model is only the backup when that result is missing or unusable; unset (or any other value) shows the AI result first. It is public and not a secret, and a change needs a rebuild.

**Photo analysis.** `POST /api/analyze` sends the photo to Gemini first, then Groq (vision input), to be analysed; the app never stores the photo. It has its own daily cap, `LLM_ANALYZE_DAILY_CAP` (150 per UTC day, counted per provider call, held in server memory), separate from the recommendation cap, and `LLM_DISABLED=1` stops photo analysis too (the page then shows a friendly "try again later" message, since there is no template for a photo). The vision model names and Groq's image support are checked in the live check before the demo.

## Where things live

| Path | What |
|---|---|
| `app/` | Pages (`upload`, `upload/guide`, `report`) and API routes (`api/analyze`) |
| `lib/` | Pure helpers (`resizeImage`, `qualityMessages`, `faceCheck`) |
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
- **Stateless and private.** Photos are processed in memory, never written to disk or a database. No analytics on the upload page.
- **Disclaimer always visible**, derma banner on `severe` or `referral_flag`.
- **No extras.** Implement the story's acceptance criteria, nothing more. Stretch work (US-7) starts only after US-1–6 pass.
- **Style with Tailwind, everyone.** Use Tailwind v4 classes in `className` for all UI. No CSS modules, styled-components, other UI/CSS libraries, or inline `style={{…}}` (except values only known at runtime, such as overlay coordinates).
  - Config lives in [app/globals.css](app/globals.css) (`@theme inline`); v4 needs no `tailwind.config` file. Our brand colour is teal, from the official brand guide: `bg-brand` with `text-brand-foreground` on it (both change in dark mode), and `bg-brand-soft` for a light teal tint. Amber (`accent`, `accent-soft`) is the accent, for warnings only. Add shared colours there and use them by name, not as hex codes in components.
  - Write class names in full: `bg-${colour}-100` is not picked up. Add `dark:` variants, and start from the phone layout, then `sm:` / `lg:`.
  - Reuse the shared layout classes in [lib/site.ts](lib/site.ts) (`PAGE_MAIN_CLASS`, `CARD_MAIN_CLASS`, `CARD_CLASS`) for new pages.
- **Tests:** pure logic gets a `node:test` file in `__tests__/`. Photo-quality cases (T3) stay manual; see SPEC.md §13.
- Conventional Commits (`feat(us-6): …`), small PRs.

## Deploy

Public URL is required for the demo. Set the same env vars on the host as in `.env.local`. Never expose server keys to the browser bundle (test T8).
