# SLO/SLI Configuration — camera-capture-option

## Decision

No formal SLO/SLI tracking is set up for this hackathon deployment — there's no monitoring platform wired up to measure against a target. This is a decision, not an oversight: `observability-setup-questions.md` Q1 selected Minimal scope.

## Informal targets (manual verification only, not tracked/alerted)

| Journey | Informal expectation | How verified |
|---------|----------------------|---------------|
| `/upload` page loads | No console errors, loads on first try | Manual check after deploy |
| Existing upload→analyse flow | Still works after this change (regression) | Smoke test checklist |
| Camera capture→analyse flow (new) | Works on Android Chrome + iPhone Safari (primary personas) | Smoke test checklist, P0 devices |

No error budget, no burn-rate alerting — there is nothing automated to burn a budget against yet.
