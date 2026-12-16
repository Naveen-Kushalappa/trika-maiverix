# Quality Gates — Concern-to-ingredient map (B2)

Gates a pull request must pass before it merges to `main`. They enforce the commands that Build and Test ran and recorded in `test-results.md`.

| Gate | Command | Passing result | Last result (Build and Test, 2026-12-16) |
|---|---|---|---|
| Tests | `npm test` | Exit 0, no failing test | 50 of 50 pass |
| Lint | `npm run lint` | Exit 0 (warnings allowed) | 0 errors, 9 warnings |
| Build | `npm run build` | Exit 0 | Compiled, 9 pages prerendered |
| Review | One review from another developer; Naveen merges (team practices) | Approved | Not part of CI |

## Not gates

- **Line coverage:** no minimum. The team waived the 80% floor for this hackathon (Testing Posture, Q8) and the project has no coverage tool.
- **Formatting:** Prettier is not installed yet (team to-do), so it is not a gate.
- **Deployment checks:** the host and deployment steps are not decided.

## Status

Enforcement is not in place yet: there is no workflow file and no branch protection requiring it. Until both exist, these gates are checked by hand before each PR (`npm test && npm run lint && npm run build`, as the team rule says).
