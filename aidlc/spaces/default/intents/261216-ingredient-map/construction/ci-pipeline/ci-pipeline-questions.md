# CI Pipeline Questions — Concern-to-ingredient map (B2)

The team practices already settle most of this: the CI tool is GitHub Actions, the branch model is GitHub Flow (short `feat/<task-id>-<slug>` branches into `main` by pull request), and the quality gate is `npm test`, `npm run lint` and `npm run build` on every PR, with a failing run blocking the merge. There is no artifact repository (a Next.js app with no packaged output). The workflow file `.github/workflows/` does not exist yet (a team to-do with no named owner). One point is open.

## Q1. [Developer] Should this work add the real GitHub Actions workflow file to the repository?

Why it matters: a workflow file in this PR starts running on every later PR for the whole team, and the team's host and deployment are still undecided. Making a failing run block the merge is a separate GitHub branch-protection setting that only a repository admin can change, not something this work can do.

- A. Yes: add `.github/workflows/ci.yml` (Node 22, `npm ci`, then `npm test`, `npm run lint`, `npm run build`, on pull requests to `main`) in this PR
- B. No: document the pipeline in `ci-config.md` and `quality-gates.md` only, and leave the workflow file to the team (the existing to-do)
- X. Other (please specify)

[Answer]: B

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
