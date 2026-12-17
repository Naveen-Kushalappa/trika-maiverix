# Project-Level Rules

> Project-specific specialisation and corrections. Loaded after `org.md` and
> `team.md` as strict-additive guidance.
> Populated by practices-discovery and the self-learning loop.
>
> Use sparingly: most teams don't need a project layer. Reach for it
> only when this specific project needs stable, durable guidance beyond the
> team practice (for example, package-specific release checks or an additional
> regression suite for a legacy component).

## Way of Working

<!-- Project-specific specialisation. Example: -->
<!-- This monorepo requires package-scoped branch names and a package owner -->
<!-- review in addition to the team's normal merge policy. -->
<!-- A project that merges into another branch than team.md names says so on its own line, read before team.md's: -->
<!-- - **Integration branch**: develop -->

## Walking Skeleton

<!-- Project-specific specialisation. Example: -->
<!-- The walking skeleton must exercise the legacy service adapter as well -->
<!-- as the new service boundary. -->

## Testing Posture

<!-- Project-specific specialisation. -->

## Guard Policy

<!-- Project-specific. Mode: strict, relaxed, or off. Strict here holds for every intent, whatever one person asks in chat; relaxed or off here applies to every intent whose policy came from its scope, unless the person sets another; changing this line changes it. A section under the retired Change Control heading, written by an earlier release, is still read. -->

## Deployment

<!-- Project-specific specialisation. -->

## Code Style

- ALWAYS style UI with Tailwind v4 classes. NEVER add CSS modules, styled-components, another UI/CSS library, or inline `style` (except values only known at runtime).
- The standard brand colour is teal (`bg-brand` with `text-brand-foreground`; lighter in dark mode), with amber (`accent`, `accent-soft`) as the accent for warnings, from the official brand guide. NEVER introduce another accent colour without asking.
- Tailwind is configured in `app/globals.css` (`@theme inline`), not in a `tailwind.config` file. Add shared colours there and use the named classes (`bg-brand`, `bg-brand-soft`) instead of hex codes. Full notes: `README.md`, "Project rules".

<!-- Project-specific specialisation. -->

## Tech Stack

<!-- Technology choices locked for this project. -->

## Decided

<!-- Decisions made in earlier stages that should not be re-asked. -->
<!-- Format: DECIDED: [decision] (Stage [slug], [date]) -->

## Scope Overrides

<!-- Custom scope rules for this project. -->

## Forbidden

<!-- Populated by practices-discovery affirmation gate. -->
<!-- Format: - NEVER [behavior] (affirmed [date]) -->
<!-- Example: - NEVER throw exceptions across service layer boundaries (affirmed 2026-05-17) -->

- NEVER push directly to `main`, the lead included. (affirmed 2026-12-16)

- NEVER change the SPEC.md §8 analysis JSON contract after its freeze (Tue Dec 15, 12:00). (affirmed 2026-12-16)

- NEVER write user photos to disk or a database; process them in memory only. (affirmed 2026-12-16)

- NEVER add analytics to the upload page. (affirmed 2026-12-16)

- NEVER import AI provider keys into client components, expose them in the browser bundle, or commit them to the repo. (affirmed 2026-12-16)

- NEVER implement more than the user story's acceptance criteria. (affirmed 2026-12-16)

- NEVER start stretch work (US-7) before US-1 to US-6 pass. (affirmed 2026-12-16)

- NEVER commit `aidlc/.aidlc-engine/`. (affirmed 2026-12-16)

## Mandated

<!-- Populated by practices-discovery affirmation gate. -->
<!-- Format: - ALWAYS [behavior] (affirmed [date]) -->
<!-- Example: - ALWAYS use Result<T,E> for fallible operations in service layer (affirmed 2026-05-17) -->

- ALWAYS build UI and recommendation code against the SPEC.md §8 analysis contract and mock JSON, not the live model. (affirmed 2026-12-16)

- ALWAYS select products with deterministic, unit-tested code; the LLM only writes explanations for products already chosen. (affirmed 2026-12-16)

- ALWAYS keep the medical disclaimer visible, and show the dermatologist banner when any concern is `severe` or `referral_flag` is true. (affirmed 2026-12-16)

- ALWAYS give pure logic a `node:test` file in `__tests__/`. (affirmed 2026-12-16)

- ALWAYS keep AI provider keys in `.env.local` locally and in host environment variables, read only in server code. (affirmed 2026-12-16)

- ALWAYS make `npm test && npm run lint && npm run build` pass locally before opening a PR. (affirmed 2026-12-16)

- ALWAYS commit the AI-DLC records (`aidlc/` state, audit, stage artifacts) together with the feature they belong to. (affirmed 2026-12-16)

- ALWAYS add one line to SPEC.md §15 (AIDLC log) per feature: what AI produced, what the team decided or changed, and why. (affirmed 2026-12-16)

- ALWAYS write commit messages as Conventional Commits (for example `feat(us-6): ...`) and keep PRs small. (affirmed 2026-12-16)

- ALWAYS bring every change to `main` through a pull request from a `feat/<task-id>-<slug>` branch, with one review from another developer and the merge left to Naveen; this applies to everyone, the lead included. (affirmed 2026-12-16)

- ALWAYS read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js code. (affirmed 2026-12-16)

- ALWAYS run every change to the application code through the AI-DLC workflow (reverse-engineering through its completion gate, with its intent record and audit trail), however small the change looks — a one-line CSS tweak, a copy edit, or a merge-conflict resolution included. Never make a direct edit outside AI-DLC on the assumption that a change is "too small" to warrant it. (affirmed 2026-12-17)

## Corrections

<!-- Project-specific corrections from human feedback. -->
<!-- Format: NEVER/ALWAYS [behavior] (learned [date]) -->
