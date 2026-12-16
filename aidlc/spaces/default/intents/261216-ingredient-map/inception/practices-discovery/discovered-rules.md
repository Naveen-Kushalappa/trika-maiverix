# Discovered Rules — Team Maverix (Daily Face)

> Only hard constraints the team has stated: README.md "Project rules",
> "Run it", "Building a feature" and "Deploy"; SPEC.md §7, §8 and §12;
> AGENTS.md; and the practices interview (Q1). Practices and preferences stay
> in `team-practices.md`. The source of each rule is listed in `evidence.md`.

## Mandated

- ALWAYS build UI and recommendation code against the SPEC.md §8 analysis contract and mock JSON, not the live model.
- ALWAYS select products with deterministic, unit-tested code; the LLM only writes explanations for products already chosen.
- ALWAYS keep the medical disclaimer visible, and show the dermatologist banner when any concern is `severe` or `referral_flag` is true.
- ALWAYS give pure logic a `node:test` file in `__tests__/`.
- ALWAYS keep AI provider keys in `.env.local` locally and in host environment variables, read only in server code.
- ALWAYS make `npm test && npm run lint && npm run build` pass locally before opening a PR.
- ALWAYS commit the AI-DLC records (`aidlc/` state, audit, stage artifacts) together with the feature they belong to.
- ALWAYS add one line to SPEC.md §15 (AIDLC log) per feature: what AI produced, what the team decided or changed, and why.
- ALWAYS write commit messages as Conventional Commits (for example `feat(us-6): ...`) and keep PRs small.
- ALWAYS bring every change to `main` through a pull request from a `feat/<task-id>-<slug>` branch, with one review from another developer and the merge left to Naveen; this applies to everyone, the lead included.
- ALWAYS read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js code.

## Forbidden

- NEVER push directly to `main`, the lead included.
- NEVER change the SPEC.md §8 analysis JSON contract after its freeze (Tue Dec 15, 12:00).
- NEVER write user photos to disk or a database; process them in memory only.
- NEVER add analytics to the upload page.
- NEVER import AI provider keys into client components, expose them in the browser bundle, or commit them to the repo.
- NEVER implement more than the user story's acceptance criteria.
- NEVER start stretch work (US-7) before US-1 to US-6 pass.
- NEVER commit `aidlc/.aidlc-engine/`.
