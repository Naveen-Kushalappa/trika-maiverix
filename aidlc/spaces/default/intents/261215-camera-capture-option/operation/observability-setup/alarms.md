# Alarms — camera-capture-option

## Platform reality

No AWS SNS/CloudWatch alarms apply — there is no AWS infrastructure. Vercel has no built-in alerting on the free/hobby tier used here.

## Manual watch list (until automated alerting exists)

| Condition | How to detect | Action |
|-----------|----------------|--------|
| Deploy failure | Vercel dashboard shows a failed build | Fix and redeploy; do not merge further PRs until green |
| `/upload` page fails to load | Manual check after each deploy (see `rollback-runbook.md` in deployment-execution) | Follow rollback trigger criteria already documented |
| Camera feature broken across devices | Smoke test checklist in `deployment-execution/smoke-test-results.md` | Open an issue; not a rollback trigger unless it also breaks the existing upload flow |

## Not provisioned (by decision, this stage)

No automated alerting/paging. Revisit if this moves beyond hackathon scope — Vercel Pro/Enterprise and a hosted error tracker (e.g. Sentry) both support real alert routing.
