# Team-Level Rules

> This team's affirmed practices and corrections. Loaded after `org.md` as
> strict-additive guidance.
> Populated by the practices-discovery affirmation gate. Edit at the gate,
> not directly.

## Way of Working

- **Integration branch**: main
- **Changes reach main**: by pull request
- Every change reaches `main` through a pull request. This applies to everyone, Naveen included; nobody pushes directly to `main`. (Q1)
- Each task lives on its own `feat/<task-id>-<slug>` branch cut from `main`, and the task's code and its AI-DLC records both stay on that branch until the PR is merged. (Q2)
- PRs are merged into `main` with a merge commit that keeps the branch history; we do not squash or rebase. (Q3)
- Our branching model is GitHub Flow: one long-lived branch, `main`, short-lived task branches, and no `develop` or release branches. For AI-DLC Construction worktrees this means base `main`, target `main`, merge strategy `merge` (a no-fast-forward merge commit), not the framework's default squash.
- We work one task at a time from PLAN.md (task IDs such as `B2`), and say in the team channel which task we are picking up before we start.
- Each PR is small, gets one review from another developer, and Naveen merges it to `main`.
- Reviewers: Mahantha reviews Aravind's and Sivasankari's UI-logic PRs; Naveen reviews the rest. Jayaprakash's PRs get a paired review from Naveen.
- We write commit messages as Conventional Commits, scoped to the user story (`feat(us-6): ...`); AI-DLC records go in their own `chore:` commit on the same branch.
- We build features through AI-DLC with the `mvp` scope unless told otherwise; a human approves every gate.
- We commit the AI-DLC records (`aidlc/` state, audit, stage artifacts) with the feature, never `aidlc/.aidlc-engine/`.
- Every feature PR adds one line to SPEC.md §15 (AIDLC log): what AI produced, what we decided or changed, and why.

## Walking Skeleton

- At product level we already work skeleton-first: everyone builds against the frozen SPEC §8 contract and mock JSON, `/api/analyze` started as a stub, the stub flow goes to the public URL first (task E1), and real pieces are swapped in at the Wednesday-night integration (task I1).
- Inside AI-DLC we build a thin end-to-end slice first for features that touch several layers (for example UI, API route and `lib/` together): the first Unit is the thinnest working path through all of them, verified with `npm test && npm run lint && npm run build` before later Units start. (Q6)
- We skip the separate slice for single-module tasks such as B2 (one pure `lib/` module plus its test file): the module is the whole Unit, so there is no skeleton checkpoint. (Q6)

## Testing Posture

- **Methodology**: custom
- **Methodology evidence**: The team chose a mixed cadence (Q7 B): test-first for the pure, deterministic rules code in `lib/` that picks products and maps ingredients (PLAN tasks B2, B3, B6), whose "Done when" columns are already written as test outcomes, and test-after for everything else, which matches how the camera-capture feature was built.
- **Ordering**: For the pure rules modules (B2, B3, B6) we write the `node:test` cases first, run them and see them fail, then implement the module until they pass; for every other module we implement it first, then write and run its tests before opening the PR.
- Pure logic gets a `node:test` file in `__tests__/`, one file per `lib/` module (README Project rules).
- Tooling: Node's built-in `node:test` and `node:assert/strict`, run by `node --experimental-transform-types --test '__tests__/**/*.test.ts'` (needs Node 22 or newer). No test framework or mocking library; SPEC §15 records "zero new dependencies" for tests.
- Test conventions: plain `test()` calls with no `describe`; lib modules imported by relative path with the `.ts` extension; spec vocabularies looped `as const` so a missing spec code fails a test; globals mocked on `globalThis` and restored in `finally`.
- Pages, route handlers and browser-only modules (`faceCheck`, `resizeImage`) have no automated tests. Photo-quality cases (T3) and the rest of the SPEC §13 plan (T1, T2, T6, T7, T8) are run by hand on Thursday; T4 and T5 are automated in `npm test`.
- Before every PR, `npm test && npm run lint && npm run build` must pass locally.
- CI: a minimal GitHub Actions workflow runs `npm test`, `npm run lint` and `npm run build` on every PR, and a failing run blocks the merge. (Q8) **To do:** the workflow file (`.github/workflows/`) does not exist yet.
- Coverage: no minimum. The team waives the framework's 80% line-coverage floor for this hackathon; CI is the only gate added. (Q8)

## Guard Policy

<!-- Affirmed by the team. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless project.md or the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

- **Open point**: How the app is deployed is not settled yet (Q4: "Not sure about this yet"). Vercel is the candidate the team picked in the earlier camera-capture work, but whether it is connected, whether `main` goes live on the demo URL, and whether PRs get preview URLs are all unconfirmed.
- **Open point**: Whether `main` is frozen before the demo is not decided yet (Q5: "Not decided yet on this"). PLAN's Friday "fix only P1 bugs" note stands as the plan until the team decides.
- What is settled: the demo needs a public URL (README Deploy), and Jayaprakash owns getting there (task E1: Vercel or equivalent, env vars set, stub flow works on a phone).
- Host environment variables match `.env.local`; server keys are never exposed to the browser bundle (test T8).
- Environments, release cadence and rollback steps are decided together with the host; until then the only build checks are the local `npm test && npm run lint && npm run build` and, once added, the PR CI run.

## Code Style

- Linter: ESLint 10 with `eslint-config-next` `core-web-vitals` and `typescript` presets (`eslint.config.mjs`), run with `npm run lint` locally and, once the workflow exists, in PR CI.
- Formatter: we add Prettier, configured to match the current style: 2-space indentation, single quotes, semicolons, trailing commas in multi-line literals. (Q9) **To do:** Prettier is not installed or configured yet; until it is, we keep that style by hand.
- TypeScript `strict` mode; `app/` imports use the `@/` alias with no extension; tests import lib modules by relative path with `.ts`.
- `lib/` modules are pure TypeScript with no React or Next.js imports, named exports only, and no default exports.
- Spec vocabularies are string-literal union types spelled exactly as the SPEC §8 codes (snake_case), and lookup tables are exhaustive `Record<Union, T>` maps so the compiler catches a missing key.
- Comments cross-reference SPEC sections (`// Reason codes from spec section 8`); deliberate simplifications carry a short "ponytail" comment with the upgrade path.
- Styling is Tailwind utility classes only, with `dark:` variants; no custom CSS beyond `globals.css`.
- Components that use browser APIs are marked `'use client'`; secrets are read only in server code.
- We read the matching guide in `node_modules/next/dist/docs/` before writing Next.js code, because Next.js 16 differs from older releases (README, AGENTS.md).
## Forbidden

<!-- Team-specific forbidden patterns -->

## Mandated

<!-- Team-specific mandates -->

## Corrections

<!-- Self-learning loop appends here. -->
