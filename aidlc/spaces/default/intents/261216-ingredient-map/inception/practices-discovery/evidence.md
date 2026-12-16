# Practices Discovery Evidence — 261216-ingredient-map

Lead draft and final integration by `aidlc-pipeline-deploy-agent`. Collaborators are off for this
scope (`mvp`), so no support reviews ran and there are no contribution files.
Repository snapshot: commit `dde73a9` on `main` (working tree has uncommitted
reverse-engineering updates under `aidlc/`, which do not affect practices).
Active-space `memory/team.md` and `memory/project.md` are still empty
templates, so this is a first run with no affirmed baseline; `memory/org.md`
supplied the framework defaults the draft is compared against.

## Inspected

| Source | What it established |
|---|---|
| `git log --all` (14 commits) and `git branch -a` | One long-lived branch, `main`. Every `main` commit was pushed directly by Naveen; the only merge commit (`f4e56c0`) is a `git pull` merge, not a PR. One remote feature branch, `origin/feat/C1-US-1-Consent` (Sivasankari, 3 commits on top of `dde73a9`, not merged), follows the `feat/<task-id>-<slug>` pattern and puts AI-DLC records in a separate `chore:` commit. Commit subjects mix Conventional Commits (`feat(us-2+us-3): ...`, `feat: ...`, `chore: ...`) with plain sentences (`Add option to open camera to upload images`). |
| `git log -S'Naveen merges'` | The PR-and-review rule entered README/PLAN in `33773e8` (Dec 15, 18:08 IST); `857f49b` and `dde73a9` were still pushed directly to `main` after it. |
| `README.md` "Run it" | Commands: `npm run dev`, `npm test` (node:test, no framework), `npm run lint`, `npm run build`. Secrets in `.env.local`, server code only. |
| `README.md` "Building a feature" | AI-DLC with `mvp` scope by default; human approves every gate; local `npm test && npm run lint && npm run build` must pass; commit AI-DLC records but not `aidlc/.aidlc-engine/`; one SPEC §15 line per feature; branch `feat/<task-id>-<slug>`, PR, one review, Naveen merges. |
| `README.md` "Project rules" | Contract first; rules pick, AI explains; stateless and private; disclaimer always visible; no extras; pure logic gets a node:test file; Conventional Commits and small PRs. These became `discovered-rules.md`. |
| `README.md` "Deploy" | Public URL required for the demo; host env vars match `.env.local`; never expose server keys (T8). |
| `PLAN.md` "Cadence" | One 30-minute sync plus async standup; branch per task; PR reviewed by one other dev; Naveen merges to `main`; Mahantha reviews Aravind/Sivasankari UI-logic PRs, Naveen the rest. |
| `PLAN.md` day plan | E1: deploy to Vercel or equivalent (Jayaprakash). I1: integrate on the deployed URL Wednesday night. Thursday: testing and submission. Friday: fix only P1 bugs. Dependency rule: everyone builds against the contract and mock JSON. |
| `SPEC.md` §7, §8, §12, §13, §15 | Rules pick / AI explains; contract frozen after Tue noon; privacy, safety and secrets NFRs; T1–T8 test plan; §15 records the "node:test, zero new dependencies, T3 manual" test decision. |
| `AGENTS.md` | Read `node_modules/next/dist/docs/` before writing Next.js code. |
| `package.json` | Scripts as above; test script needs Node 22+ (`--experimental-transform-types`); no `engines` field; no Prettier, Husky, coverage or test framework packages. |
| `eslint.config.mjs` | ESLint 10 flat config with `eslint-config-next` `core-web-vitals` and `typescript` presets; default ignores only. |
| `tsconfig.json` | `strict: true`, `noEmit`, `allowImportingTsExtensions`, `@/*` alias. |
| `.gitignore` | Ignores `.env*`, `.vercel`, `/coverage`, `.next`; AI-DLC block present. Line 1 is a stray `<<<<<<< HEAD` merge-conflict marker. |
| Root listing | No `.github/` (no CI), no `.husky/`, no `.prettierrc`, no `.editorconfig`, no `.nvmrc`, no `vercel.json`, no Dockerfile. |
| `lib/qualityMessages.ts` (style sample) | 2-space indent, single quotes, semicolons, trailing commas, named exports, `Record<Union, string>` maps, spec cross-reference comment. |
| `aidlc/spaces/default/intents/261215-camera-capture-option/operation/` | Prior intent's deployment records: the human chose Vercel (auto-deploy on push to `main`, HTTPS default); `main` = production, other branches = preview URLs; rollback by promoting the previous Vercel deployment. |

### Reverse-engineering artifacts consumed

| Artifact | Used for |
|---|---|
| `code-structure` (`codekb/trika-maiverix/code-structure.md`) | `lib/` and test conventions: named exports, spec-literal unions, `Record` maps, `.ts` imports in tests, no `describe`, globals mocked on `globalThis`. |
| `technology-stack` (`codekb/trika-maiverix/technology-stack.md`) | Node 22+ requirement implied by the test script; Vercel planned; no CI. |
| `dependencies` (`codekb/trika-maiverix/dependencies.md`) | Minimal dependency set; no test, coverage or formatter tooling; planned `zod` and provider SDKs. |
| `code-quality-assessment` (`codekb/trika-maiverix/code-quality-assessment.md`) | 3 test files / 18 cases, no coverage tooling, lint not enforced in CI, `.gitignore` conflict marker, no CI/CD. |
| `architecture` (`codekb/trika-maiverix/architecture.md`) | Single Next.js deployable; `lib/` as the pure, testable layer; rules-pick/AI-explains layering. |
| `business-overview` (`codekb/trika-maiverix/business-overview.md`) | Hackathon scope boundaries and business rules (stateless photos, disclaimer, server-only keys) that back the discovered rules. |

## Established by evidence

- Integration branch is `main`; changes are meant to reach it by pull request (README step 8, PLAN Cadence).
- Branch naming `feat/<task-id>-<slug>`, one reviewer, Naveen merges, named reviewer split.
- Conventional Commits and small PRs are the written rule.
- Testing tool and location: `node:test` in `__tests__/`, one file per `lib/` module, no framework; T3 manual.
- Local quality gate: `npm test && npm run lint && npm run build`.
- Lint: ESLint with the Next.js presets; TypeScript strict.
- Deployment target is a public URL, owned by Jayaprakash (E1); secrets server-only.
- All hard constraints in `discovered-rules.md` are written in README, SPEC or AGENTS.

## Inferred in the lead draft (before the interview)

These were the lead's DRAFT inferences. The interview settled most of them;
the outcome is noted after each.

- Branching shape: GitHub Flow with short-lived branches; no `develop` or release branches. Kept, now confirmed by Q2.
- PR merge style: unknown; framework default (squash) assumed for AI-DLC worktrees. Replaced by Q3: merge commit, no squash.
- Methodology test-after, from the camera-capture intent's code-then-tests order. Replaced by Q7: `custom` (test-first for B2, B3, B6; test-after elsewhere).
- Walking skeleton follows the `mvp` scope default for every intent. Narrowed by Q6: only for features that touch several layers.
- Vercel with `main` = production and per-branch previews; one environment, no staging, no manual production gate. Not confirmed (Q4); removed from the practices and kept as an open point.
- Rollback by Vercel promote or `git revert`. Removed with the Vercel assumption; open until the host is settled.
- Friday change freeze except P1 fixes. Not decided (Q5); kept as an open point.
- Formatting by hand in the existing style; no formatter. Replaced by Q9: add Prettier matching the current style.

## Interview decisions

All nine questions answered in `practices-discovery-questions.md`; the
consolidated summary was confirmed as "Looks correct". Collaborators were off,
so the lead integrated the answers alone.

| Q | Area | Answer | Where it landed |
|---|---|---|---|
| Q1 | Way of Working | A: everyone, the lead included, goes through a PR | `team-practices.md` Way of Working; `discovered-rules.md` Mandated (PR for every change) and Forbidden (no direct push to `main`) |
| Q2 | Way of Working | A: `feat/<task-id>-<slug>` branch from `main`, merged to `main` by PR | Way of Working; `- **Integration branch**: main`, `- **Changes reach main**: by pull request` |
| Q3 | Way of Working | B: merge commit that keeps branch history | Way of Working; AI-DLC worktrees use GitHub Flow with `--strategy merge`, not squash |
| Q4 | Deployment | X: "Not sure about this yet" | Deployment, open point; Vercel not asserted |
| Q5 | Deployment | X: "Not decided yet on this" | Deployment, open point |
| Q6 | Walking Skeleton | B: yes for multi-layer features; no for single-module tasks like B2 | Walking Skeleton |
| Q7 | Testing Posture | B: tests first for B2, B3, B6; tests after for everything else | `- **Methodology**: custom` with evidence and an explicit Ordering sentence |
| Q8 | Testing Posture | C: minimal GitHub Actions test/lint/build on PRs, no coverage minimum | Testing Posture; the 80% floor is waived by the team; CI marked to do |
| Q9 | Code Style | B: add Prettier, configured to match the current style | Code Style; marked to do |

Consequences for the framework defaults in `memory/org.md`:

- Conflict 1 (PR rule vs. history) is resolved in favour of the written rule: from now on every change, the lead's included, goes through a PR.
- Conflict 2 (`mvp` testing floor) is resolved by the team: CI before merge is adopted, the 80% line-coverage floor is waived.
- Conflict 3 (deployment default) is not resolved; it stays open with Q4 and Q5.
- The org default of squash-merging Bolt branches is replaced by a merge commit (Q3).

## Conflicts between evidence and practice

1. **Written PR rule vs. history.** README and PLAN say PR + review + Naveen merges, but every commit on `main`, including two after the rule was written, was a direct push by the lead, and the camera-capture intent deployed by pushing straight to `main`.
2. **Framework `mvp` testing floor vs. repo.** `memory/org.md` adds an 80% line-coverage floor and CI execution before merge for `mvp`; the repo has no coverage measurement and no CI.
3. **Framework deployment default vs. team setup.** `memory/org.md` assumes deploy-on-merge to staging with a gated production; the team has a single public URL that `main` deploys to directly.
4. **Commit format.** The rule is Conventional Commits scoped by story (`feat(us-6)`), but history has unscoped `feat:` and plain-sentence subjects, and the brief for this intent names a task ID (`B2`), not a story.
5. **Branch name case.** The pattern is `feat/<task-id>-<slug>`; the one real branch is `feat/C1-US-1-Consent` (uppercase, story ID inside the slug).

## Unresolved uncertainty

- **Deployment (Q4, open).** The team is not sure yet how the app is deployed. The Vercel connection, preview settings and environment variables live outside the repo and could not be verified; no `vercel.json` exists. Environments, rollback steps and any production gate depend on this answer.
- **Demo freeze (Q5, open).** Whether `main` is frozen after the Thursday-night submission is not decided.
- **CI not set up (Q8, to do).** There is no `.github/workflows/` yet; until the workflow exists, the PR gate is the local `npm test && npm run lint && npm run build` only.
- **Prettier not set up (Q9, to do).** No Prettier package or config exists yet; adding it may reformat existing files, which is best done in its own PR.
- **Commit scoping and branch case (conflicts 4 and 5, not asked).** The written rule scopes commits by user story, while this intent is named by task ID (`B2`); the one real branch uses uppercase IDs (`feat/C1-US-1-Consent`). The practices keep the written rule; the team may want to settle this later.
- **Lead's direct pushes.** Q1 makes the PR rule binding on the lead from now on; the earlier direct pushes (`857f49b`, `dde73a9`) stay in history as they are.
- Whether any PR has been opened on GitHub could not be checked offline; local refs show none merged.
- `.gitignore` line 1 (`<<<<<<< HEAD`) is a leftover conflict marker. It is harmless to git (treated as a pattern that matches nothing) but should be removed; it is outside this stage's scope.
