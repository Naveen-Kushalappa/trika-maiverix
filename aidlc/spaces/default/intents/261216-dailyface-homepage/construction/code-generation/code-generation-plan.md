# Code Generation Plan: DailyFace Homepage with Header and Footer

## Summary

- Builds: a shared DailyFace header and footer, a real homepage, and the DailyFace page title
- Touches: `app/layout.tsx`, `app/page.tsx`, new `app/_components/` header, footer and copyright files, new `lib/site.ts`
- Tests: 8 unit tests in one new file, `__tests__/site.test.ts`, run with the existing runner

## Approach

Test-after, as the Testing Contract says (`test-after`, Minimal strategy, express scope: one test per requirement that can be tested without a browser, existing suite stays green).

All wording and links live in one small module, `lib/site.ts`, so the header, footer, homepage and tests read the same text. The header and footer are server components and are placed in `app/layout.tsx`, so every page gets them. The footer year is read inside a cached server component, because Next.js 16 with `cacheComponents` fails a prerender that calls `new Date()` in an ordinary server component (`node_modules/next/dist/docs/messages/blocking-prerender-current-time.md`).

There is no browser or DOM test tooling in the project. The component and layout requirements are therefore checked by `npm run build`, `npx tsc --noEmit`, the unit tests on `lib/site.ts`, a few text checks on the page files, and the manual checks listed in `unit-test-instructions.md`.

## Steps

- [x] **Step 1: Project structure and test runner.** Confirm the existing runner (`scripts/run-tests.mjs`, `node:test`) works, and use `node scripts/run-tests.mjs __tests__/site.test.ts` as this work's command. No new dependency and no new config file. (NFR5)
- [x] **Step 2: Site content module (business logic), `lib/site.ts`.** Export `APP_NAME` ("DailyFace"), `APP_DESCRIPTION`, `COPYRIGHT_OWNER` ("DailyFace by Trika Technologies"), `DISCLAIMER`, `NAV_LINKS` (Home `/`, How it works `/#how-it-works`, Privacy `/consent`, Get started `/consent`), `FOOTER_LINKS` (Home `/`, Get started `/consent`), `HOW_IT_WORKS_STEPS` (agree, follow the guide, upload or take a photo, read the report), and `copyrightLine(year)`. (FR2.3, FR3.1, FR3.2, FR3.3, FR4.3, FR5.1)
- [x] **Step 3: Tests for the site content module.** Write `__tests__/site.test.ts` and run it. Tests: (1) nav links in order with the right targets (FR2.3); (2) footer links (FR3.3); (3) `copyrightLine(2026)` gives the exact line (FR3.1); (4) disclaimer text (FR3.2); (5) app name, and the description is not the starter text (FR5.1); (6) every link target is an internal path or an `/#anchor`, so no dead external link (FR2.3, FR3.3); (7) `app/page.tsx` has no starter content and keeps `btn-get-started` linking to `/consent` (FR4.2, FR4.4); (8) `app/layout.tsx` renders the header and the footer (FR1.1).
- [x] **Step 4: Header component (frontend), `app/_components/SiteHeader.tsx`.** A `<header>` with the brand text "DailyFace" linking to `/` in one wrapper that can later hold a logo image (FR2.1, FR2.2), and a `<nav aria-label="Main">` with the four links from `NAV_LINKS`, Get started styled as a button (FR2.4). Links wrap on narrow screens (FR2.5, NFR2). Visible focus outline and `data-testid` on the brand and each link (NFR1). Light and dark colours from the existing tokens (NFR3).
- [x] **Step 5: Copyright component, `app/_components/Copyright.tsx`.** An async server component with `'use cache'` and `cacheLife('days')` that renders `copyrightLine(<current year>)`, so the year is current and the prerender does not fail (FR3.1, NFR4).
- [x] **Step 6: Footer component (frontend), `app/_components/SiteFooter.tsx`.** A `<footer>` with the copyright (inside `Suspense` if the build asks for it), the disclaimer, and a `<nav aria-label="Footer">` with `FOOTER_LINKS` (FR3.1, FR3.2, FR3.3, NFR1, NFR2, NFR3).
- [x] **Step 7: Shared layout and metadata, `app/layout.tsx`.** Put `SiteHeader` above and `SiteFooter` below the page content, with the content in a growing column so full-height pages still fill the space and the footer stays at the bottom (FR1.1, FR1.2, FR1.3). Replace the "Create Next App" title and description with `APP_NAME` and `APP_DESCRIPTION` (FR5.1).
- [x] **Step 8: Homepage, `app/page.tsx`.** Replace the starter page: a heading and short value proposition (FR4.1), the "Get started" button to `/consent` keeping `data-testid="btn-get-started"` (FR4.2), a `how-it-works` section listing `HOW_IT_WORKS_STEPS` (FR4.3), and none of the starter content (FR4.4). Remove the now-unused starter references to `next.svg` and `vercel.svg` from the page only; the files in `public/` stay.
- [x] **Step 9: Build checks.** Run `npx tsc --noEmit`, `npm run build` (the build must pass with `cacheComponents` on, NFR4), `npx eslint` on the new and changed files, and `npm test` for the full suite (28 existing plus the new tests, NFR5).
- [ ] **Step 10: Documentation and traceability.** Write `code-summary.md` and `traceability.json` for this stage.

## Requirement Coverage

| Requirement | Plan step |
|-------------|-----------|
| FR1.1, FR1.2, FR1.3 | Step 7 |
| FR2.1, FR2.2, FR2.4, FR2.5 | Step 4 |
| FR2.3 | Steps 2, 4 |
| FR3.1 | Steps 2, 5, 6 |
| FR3.2, FR3.3 | Steps 2, 6 |
| FR4.1, FR4.2, FR4.4 | Step 8 |
| FR4.3 | Steps 2, 8 |
| FR5.1 | Steps 2, 7 |
| NFR1 | Steps 4, 6 |
| NFR2, NFR3 | Steps 4, 6, 8 |
| NFR4 | Steps 5, 9 |
| NFR5 | Steps 1, 9 |

## Assumptions

None. This plan adds no data-model element. The wording in `lib/site.ts` follows the requirements; the homepage text is written here from PLAN.md task C2 (requirements assumption A1) and is for the person to check.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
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
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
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
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:cff7d75ead70300a3346098ff62caa3129571437ff17d6c28091c2ae9e854e86",
  "contract_sha256": "sha256:8dc162b647d4a0393008077356256bc796702bc876b60dcef87cbd9e02362c9f"
}
```
