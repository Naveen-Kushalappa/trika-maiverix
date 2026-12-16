# Observability Setup Questions
# Intent: camera-capture-option
# Stage: observability-setup

---

## Context

`express` scope skips NFR Design and Infrastructure Design, so there are no AWS/CloudWatch design artifacts to read. The deployed target is a Next.js app on Vercel (no AWS infra, no backend services) — confirmed in `deployment-pipeline/cd-config.md` and `deployment-execution/deployment-log.md`. The "golden signals" for this app are frontend-only: page load, camera permission/capture errors, and the existing upload→analyse flow.

## Q1. [Operations] Observability scope for this hackathon deployment

Given there's no AWS infra and no CI, what level of observability makes sense right now?

A. Minimal — rely on Vercel's built-in deployment/runtime logs and Vercel Analytics (free tier); document what to watch manually, no new tooling.
B. Add lightweight client-side error tracking (e.g., a free-tier error-tracking service) for the new camera feature specifically.
C. Skip this stage — no monitoring is needed for a hackathon demo.
X. Other (please specify)

[Answer]: A
