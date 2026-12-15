# aidlc-feature

AIDLC feature build command for the Daily Face / Maverix hackathon project.

**"AI drives. Maverix decides."** — Walk through each AIDLC stage, ask clarifying questions, wait for answers before proceeding. Never generate code until Stage 3 is complete and approved.

## Usage

```
/aidlc-feature [--depth lite|comprehensive]
```

- `--depth comprehensive` (default): ask all meaningful clarifying questions at each stage
- `--depth lite`: one key question per stage, move faster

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
