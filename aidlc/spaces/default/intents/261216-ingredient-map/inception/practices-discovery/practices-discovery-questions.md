# Practices Discovery Questions

Only what the repository evidence could not settle. Drafts: `team-practices.md`, `discovered-rules.md`, `evidence.md` in this folder.

## Q1. [Tech lead] Does the pull-request rule apply to everyone?

The README says every change goes through a PR that Naveen merges, but every commit on `main` so far was pushed directly by the lead, including two after the rule was written.

A. Everyone, the lead included, goes through a PR
B. PRs for everyone, but Naveen may push docs or hotfixes straight to `main`
C. Direct pushes to `main` are fine for the rest of the hackathon
X. Other (please specify)

[Answer]: A

## Q2. [Tech lead] Where should a task's code and AI-DLC records live?

A. A `feat/<task-id>-<slug>` branch from `main`, merged to `main` by PR
B. Local `main`, pushed to a feature branch only at PR time
X. Other (please specify)

[Answer]: A

## Q3. [Tech lead] How are PRs merged into `main`?

No PR has been merged yet, so the history does not say.

A. Squash into one commit
B. Merge commit that keeps the branch history
C. Rebase and fast-forward
X. Other (please specify)

[Answer]: B

## Q4. [Release engineer] How is the app deployed?

A. Vercel is connected: `main` goes live on the demo URL and PRs get preview URLs
B. Vercel is connected, but there are no preview URLs
C. Not connected yet
X. Other (please specify)

[Answer]: X. Not sure about this yet

## Q5. [Release engineer] Is `main` frozen before the demo?

A. Freeze `main` after the Thursday-night submission; only P1 fixes, with Naveen's approval
B. No freeze
X. Other (please specify)

[Answer]: X. Not decided yet on this

## Q6. [Quality engineer] Build a thin end-to-end slice first? A walking skeleton is a minimal version that runs the whole way through, built first to prove the pieces connect before the real features go in.

A. Yes, for every piece of work
B. Yes for features that touch several layers; no for single-module tasks like B2
C. No for all hackathon work; the stub flow and mock JSON already do this job
X. Other (please specify)

[Answer]: B

## Q7. [Quality engineer] When do tests get written?

A. After the code, everywhere (what happens today)
B. Tests first for the pure rules code (B2, B3, B6), tests after for everything else
C. Tests first everywhere
X. Other (please specify)

[Answer]: B

## Q8. [Quality engineer] Coverage and CI before merge?

The framework's default for this kind of work asks for 80% line coverage and CI before merge; the repo has neither today.

A. Waive both for the hackathon; the local `npm test && npm run lint && npm run build` check is the gate
B. Measure coverage locally with Node's built-in coverage flag, with no minimum
C. Add a minimal GitHub Actions run of test/lint/build on PRs, with no coverage minimum
D. Both CI and the 80% minimum
X. Other (please specify)

[Answer]: C

## Q9. [Developer] Should a code formatter be added?

A. No; keep the existing style plus ESLint
B. Add Prettier, configured to match the current style
X. Other (please specify)

[Answer]: B

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Way of working: everyone, the lead included, goes through a pull request; each task lives on a `feat/<task-id>-<slug>` branch from `main`; PRs are merged into `main` with a merge commit that keeps the branch history (Q1, Q2, Q3)
- Deployment: not settled yet; recorded as an open point (Q4)
- Freeze before the demo: not decided yet; recorded as an open point (Q5)
- Thin end-to-end slice first: yes for features that touch several layers; no for single-module tasks like B2 (Q6)
- Tests: written first for the pure rules code (B2, B3, B6), after the code for everything else (Q7)
- Coverage and CI: a minimal GitHub Actions run of test, lint and build on every PR, with no coverage minimum (Q8); the workflow file does not exist yet
- Formatter: add Prettier, configured to match the current style (Q9); not set up yet

- Looks correct
- Request changes

[Answer]: Looks correct
