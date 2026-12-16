# CI Configuration — Concern-to-ingredient map (B2)

Sources: the Build and Test results (`build-and-test-summary.md` and the build-test-results file `test-results.md`), the Units' `code-summary.md` files, the team practices (Testing Posture and Way of Working) and the answer in `ci-pipeline-questions.md` (Q1: document only, no workflow file in this PR). No `.github/` folder exists in the repository today, so no pipeline runs at present.

## Decisions

| Area | Decision | Source |
|---|---|---|
| CI tool | GitHub Actions | Team practices, Testing Posture (Q8) |
| Trigger | Every pull request to `main` | Team practices, Way of Working (GitHub Flow, all changes by PR) |
| Runtime | Node 22 or newer (the test runner needs it) | `unit-test-instructions.md` of both Units |
| Steps, in order | `npm ci`, `npm test`, `npm run lint`, `npm run build`; any failing step fails the run | The recorded Construction verification command, as run by Build and Test |
| Artifact repository | None: a Next.js app with no packaged output | Not applicable |
| Deployment | Not part of CI; how the app is deployed is an open team point | Team practices, Deployment |

## Workflow sketch for the team

This is what the team would add as `.github/workflows/ci.yml`. It is not added by this work (answer Q1); the team's existing to-do owns it.

```yaml
name: ci
on:
  pull_request:
    branches: [main]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run lint
      - run: npm run build
```

## What must be done outside this work

- Add the workflow file (team to-do, no owner named yet).
- Make a failing run block the merge: this is a branch-protection setting on `main` that only a repository admin can change.
- Keep the check's commands in step with the project's recorded verification command (`npm test && npm run lint && npm run build`).
