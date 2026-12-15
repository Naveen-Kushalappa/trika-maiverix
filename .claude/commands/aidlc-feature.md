# aidlc-feature

AIDLC feature build command for the Daily Face / Maverix hackathon project.

**"AI drives. Maverix decides."** — Walk through each AIDLC stage, ask clarifying questions, wait for answers before proceeding. Never generate code until Stage 3 is complete and approved.

## Usage

```
/aidlc-feature [--depth lite|comprehensive]
```

- `--depth comprehensive` (default): ask all meaningful clarifying questions at each stage
- `--depth lite`: one key question per stage, move faster

## Current repo state (update after each feature)

Done (commit faeef00): US-2 guided upload (front photo only, resize to 1024px), US-3 face-count check via `FaceDetector`, report page against stub, unit tests for `lib/qualityMessages` and `lib/resizeImage`. `/api/analyze` is a stub (`?fail=quality` for the error case); analysis passes to `/report` via `sessionStorage`.

Not started: US-1 consent, landing page, zod contract (`lib/contract.ts`), real vision analysis, face-zone overlay (`FaceLandmarker`), catalogue, matching rules, `/api/recommend`, recommendations UI, stretch US-7.

Settled decisions: Next.js 16 / TypeScript / Tailwind v4; `FaceDetector` for the quality gate; side photos deferred. Still open: vision provider, report face diagram vs overlay, differentiator, presenters (SPEC.md section 16).

Task breakdown and owners: see `PLAN.md` / `tasks.csv` (task IDs like A3, B4 map to stories).

## Stages

Work through these in order. At each stage, ask questions and **wait for answers** before moving on.

### Stage 0 — Kickoff
Ask:
- Which user story / feature are we building?
- What is the current repo state (blank, partial, parallel workstreams)?
- Which open decisions from SPEC.md section 16 are settled?

### Stage 1 — Requirements
Read the relevant user stories from SPEC.md section 6. Ask clarifying questions about anything the ACs leave ambiguous: where logic lives (client vs server), UX flows for edge cases, what is deferred vs in scope. At `--depth comprehensive`, cover all meaningful gaps.

### Stage 2 — Design
Propose the minimum file structure and component/state design that satisfies the requirements. Ask for approval or changes before proceeding. Highlight key call-outs (e.g. which library API to use, tradeoffs between options).

### Stage 3 — Code (pre-implementation questions)
Ask the remaining implementation-level questions: API stubs needed, handoff contracts, navigation targets, copy ownership. Confirm all decisions then ask "Ready to generate code?" before writing anything.

### Stage 4 — Tests
Ask what level of test coverage is wanted and where test fixtures come from. Align on what is automated vs manual (see SPEC.md section 13).

## After all stages are approved

- Build in order: deps → lib utilities → API routes → pages → tests
- Fill in SPEC.md section 15 (AIDLC log) with one line per decision
- Mark settled items in SPEC.md section 16 (open decisions)
- Update `.claude/settings.json` if new Bash commands were needed

## Rules

- Never write code before Stage 3 is approved
- Never skip a stage
- Always update the AIDLC log (SPEC.md section 15) after building
- Do not add abstractions or features beyond the current story's ACs
