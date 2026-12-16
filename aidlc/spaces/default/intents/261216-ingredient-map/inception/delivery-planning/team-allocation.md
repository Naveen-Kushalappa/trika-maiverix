# Team Allocation — Concern-to-ingredient map (B2)

A **mob** is the group that builds one Bolt together. The mvp plan skips the team-formation stage, so the planned builder for every Bolt is the AI developer agent, as the questions file default says (Q6, the only option offered; the person did not pick it). Bolt 1 is one build pass over both Units of Work (see `bolt-plan.md`).

| Bolt | Units | Builder | Human roles |
|---|---|---|---|
| 1 | `u1-ingredient-vocabulary`, then `u2-concern-map` | AI developer agent | Mahantha owns contracts C1 to C3 and reviews the work; Naveen reviews the pull request and merges it to `main` |

## Working rules from the team practices

- Task branch `feat/B2-ingredient-map`, cut from `main`; the code and the AI-DLC records stay on it until the PR is merged with a merge commit.
- One PR, small, one review from another developer; nobody pushes to `main`.
- Commit messages are Conventional Commits scoped to the user story (`feat(us-6): ...`); AI-DLC records go in their own `chore:` commit.
- The PR adds one line to SPEC.md section 15 (AIDLC log).
- Only one team member works the task, so there is no cross-team load to balance (one team, so no Program Board).
