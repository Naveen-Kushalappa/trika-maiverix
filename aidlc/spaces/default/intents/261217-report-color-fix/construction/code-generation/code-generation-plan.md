# Code Generation Plan — Report color-token fix

## Summary

- Builds: replaces raw Tailwind colors with the project's existing brand
  tokens across the report page and 5 other files, plus a regression test
- Touches: `app/report/page.tsx`, `app/_components/ContentPage.tsx`,
  `app/_components/Copyright.tsx`, `app/_components/SiteFooter.tsx`,
  `app/_components/SiteHeader.tsx`, `app/privacy/page.tsx`,
  `app/upload/page.tsx`, `__tests__/brand-colors.test.ts` (new)
- Tests: 1 new test file, 8 tests (regression + one per touched component)

## Testing Contract (applies to this plan)

- **Methodology**: custom/mixed — test-after for this module (these are UI
  page/component files, not a pure `lib/` rules module, so the team's
  "implement it first, then write and run its tests" ordering applies, not
  the pure-module test-first ordering).
- **Strategy**: Minimal — requirement-driven, happy-path floor per component.
- **Scope floor (bugfix)**: a targeted regression for the specific bug, at the
  narrowest level that reproduces it; existing suite stays green.
- Since none of the touched files are pure `lib/` modules (they are a page and
  components), and the team has no React/component test setup (`README`/
  `team.md`: pages and browser-only modules have no automated tests, zero new
  test dependencies), the narrowest level that reproduces this defect is a
  **static source-text regression test**: it reads each touched file's text
  and asserts it contains none of the specific raw Tailwind color classes this
  fix removes. This needs no new dependency (plain `node:fs` + `node:test`,
  matching the project's existing test conventions) and fails exactly when
  the bug recurs (a raw color class is reintroduced).

## Steps

- [x] **Step 1**: Verify the existing test runner. `node --experimental-transform-types --test '__tests__/**/*.test.ts'` is already the project's test command (`package.json` `npm test`); no new runner or config needed. (Testing Contract: runner-ready-before-first-test)
- [x] **Step 2**: Implement `app/report/page.tsx` — FR1.1, FR1.2, FR1.3. Replace the "Skin analysis" block's raw colors:
  - Section header + all 6 row labels (lines 97, 101, 109, 120, 130, 140, 150): `text-zinc-400 dark:text-zinc-500` → `text-muted`
  - Skin-color swatch (FR1.3): `bg-zinc-50 border-zinc-200 text-zinc-600 dark:text-zinc-400` → `bg-surface border-surface-border text-muted`
  - Acne / Redness pills (`bg-red-100 ...`), Pores pill (`bg-yellow-100 ...`), Dark spots pill (`bg-gray-100 ...`), Swellness pill (`bg-purple-100 ...`): each replaced by the existing `SEVERITY_COLOUR[severity]` mapping already used in the `concerns` section of the same file (FR1.2) — mild → `bg-brand-soft text-brand`, moderate → `bg-accent-soft text-accent`, severe → `bg-accent-soft text-accent border border-accent/40`
- [x] **Step 3**: Implement `app/_components/ContentPage.tsx` — FR2.1. `text-black dark:text-zinc-50` → `text-foreground` (both headings); `text-zinc-600 dark:text-zinc-400` → `text-muted` (intro); `text-zinc-700 dark:text-zinc-300` → `text-foreground/80` (body paragraphs, closest existing secondary-text pattern used elsewhere in the codebase)
- [x] **Step 4**: Implement `app/_components/Copyright.tsx` — FR2.1. `text-zinc-600 dark:text-zinc-400` → `text-muted`
- [x] **Step 5**: Implement `app/_components/SiteFooter.tsx` — FR2.1. `border-zinc-200 dark:border-zinc-800` → `border-surface-border`
- [x] **Step 6**: Implement `app/_components/SiteHeader.tsx` — FR2.1. `border-zinc-200 dark:border-zinc-800` → `border-surface-border`
- [x] **Step 7**: Implement `app/privacy/page.tsx` — FR2.1. `text-zinc-700 dark:text-zinc-300` → `text-foreground/80`; `text-zinc-900 hover:text-zinc-600 ... dark:text-zinc-50 dark:hover:text-zinc-300 dark:focus-visible:outline-zinc-50` → `text-foreground hover:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground`
- [x] **Step 8**: Implement `app/upload/page.tsx` — FR2.2. `border-zinc-200 bg-zinc-50 ... dark:border-zinc-700 dark:bg-zinc-900` → `border-surface-border bg-surface`
- [x] **Step 9**: Write regression test file `__tests__/brand-colors.test.ts` (test-after, per Step 2's ordering rule): for each of the 7 touched files, read its source text and assert it contains none of the specific raw color-class substrings this fix removes (`red-100`, `yellow-100`, `gray-100`, `purple-100`, `zinc-`, `text-black`), excluding `FaceScanIllustration.tsx`'s intentionally-excluded `bg-black/40` (not touched by this fix, not asserted against). One test per file plus one combined-pass test. See `unit-test-instructions.md` for the exact command and test list.
- [x] **Step 10**: Run `node --experimental-transform-types --test '__tests__/**/*.test.ts'` and confirm every test passes, the 7 new tests included, with the existing suite (`qualityMessages`, `resizeImage`, `ingredientMap`, `recommend`, `site`, `pages` tests) unaffected.
- [ ] **Step 11**: Visual/manual check (no automated test possible without new deps): load `/report`, `/privacy`, `/about` (or any `ContentPage`-based route), `/upload`, and the header/footer in both light and dark mode in the browser preview; confirm no raw colors remain and no layout shift (NFR1, NFR2).

## Story-to-code traceability

| Plan step | Requirement |
|---|---|
| Step 2 | FR1.1, FR1.2, FR1.3, NFR2, NFR3 |
| Step 3 | FR2.1 (ContentPage) |
| Step 4 | FR2.1 (Copyright) |
| Step 5 | FR2.1 (SiteFooter) |
| Step 6 | FR2.1 (SiteHeader) |
| Step 7 | FR2.1 (privacy page) |
| Step 8 | FR2.2 (upload dropzone) |
| Step 9–10 | Testing Contract scope floor (targeted regression) |
| Step 11 | NFR1, NFR2 |

No data-model element is added by this plan (no `## Assumptions` section needed — this fix changes only `className` string values).

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "ordering": "For the pure rules modules (B2, B3, B6) we write the `node:test` cases first, run them and see them fail, then implement the module until they pass; for every other module we implement it first, then write and run its tests before opening the PR.",
  "scope": "bugfix",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: custom\n- **Methodology evidence**: The team chose a mixed cadence (Q7 B): test-first for the pure, deterministic rules code in `lib/` that picks products and maps ingredients (PLAN tasks B2, B3, B6), whose \"Done when\" columns are already written as test outcomes, and test-after for everything else, which matches how the camera-capture feature was built.\n- **Ordering**: For the pure rules modules (B2, B3, B6) we write the `node:test` cases first, run them and see them fail, then implement the module until they pass; for every other module we implement it first, then write and run its tests before opening the PR.\n- Pure logic gets a `node:test` file in `__tests__/`, one file per `lib/` module (README Project rules).\n- Tooling: Node's built-in `node:test` and `node:assert/strict`, run by `node --experimental-transform-types --test '__tests__/**/*.test.ts'` (needs Node 22 or newer). No test framework or mocking library; SPEC §15 records \"zero new dependencies\" for tests.\n- Test conventions: plain `test()` calls with no `describe`; lib modules imported by relative path with the `.ts` extension; spec vocabularies looped `as const` so a missing spec code fails a test; globals mocked on `globalThis` and restored in `finally`.\n- Pages, route handlers and browser-only modules (`faceCheck`, `resizeImage`) have no automated tests. Photo-quality cases (T3) and the rest of the SPEC §13 plan (T1, T2, T6, T7, T8) are run by hand on Thursday; T4 and T5 are automated in `npm test`.\n- Before every PR, `npm test && npm run lint && npm run build` must pass locally.\n- CI: a minimal GitHub Actions workflow runs `npm test`, `npm run lint` and `npm run build` on every PR, and a failing run blocks the merge. (Q8) **To do:** the workflow file (`.github/workflows/`) does not exist yet.\n- Coverage: no minimum. The team waives the framework's 80% line-coverage floor for this hackathon; CI is the only gate added. (Q8)"
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Include a targeted regression for the bug or vulnerability.",
      "Keep the existing test suite green."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "custom",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Custom ordering - For the pure rules modules (B2, B3, B6) we write the `node:test` cases first, run them and see them fail, then implement the module until they pass; for every other module we implement it first, then write and run its tests before opening the PR.",
      "Implementation and tests - preserve that exact ordering; do not convert it to layer-local TDD.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:5d924ab682bc88740ca41ee2770bbc455ecc779d1f9f1a38b3d7f0be9b3611a7",
  "contract_sha256": "sha256:ac85fd2931433bba681d63b53b75a5fb1b00b30c0bc0d8db135f4694d15d0953"
}
```
