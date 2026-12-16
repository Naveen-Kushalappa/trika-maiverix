# Dashboards — camera-capture-option

## Platform reality

This app has no AWS infrastructure — it's a Next.js app on Vercel with no backend services. There is no CloudWatch namespace to build a dashboard in. "Dashboard" here means where to look, not a resource to provision.

## Where to look

| Signal | Where |
|--------|-------|
| Build/deploy status | Vercel dashboard → Deployments tab |
| Runtime errors (SSR/edge) | Vercel dashboard → Logs tab (real-time function/runtime logs) |
| Traffic, page views | Vercel Analytics (if enabled on the project) |
| Client-side JS errors (camera feature) | Browser DevTools console during manual smoke testing (no aggregation service wired up yet) |

## Not provisioned (by decision, this stage)

No CloudWatch dashboard, no third-party APM dashboard. If the project later moves to AWS infra or adds a hosted error tracker, this file should be replaced with that tool's dashboard config.
