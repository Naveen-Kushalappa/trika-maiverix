# Code Generation Plan: Responsive Layout and Tighter Spacing

## Summary

- Builds: one shared set of layout classes, then tighter, responsive spacing on every page, the header and the footer
- Touches: `lib/site.ts`, `app/layout.tsx`, `app/page.tsx`, `app/_components/` (SiteHeader, SiteFooter, ContentPage, StepIcon), the consent, guide, upload and report pages (wrapper classes only), `__tests__/`
- Tests: about 7 new `node:test` tests in a new `__tests__/layout.test.ts`, plus the existing 47 staying green

## Inputs

- `inception/requirements-analysis/requirements.md` (FR1 to FR5, NFR1 to NFR5). Zero-Unit express work: no `unit-of-work.md`.
- Scan: `inception/reverse-engineering/developer-scan.md` (the class-level table of today's spacing).
- Testing Contract: methodology `test-after`, Minimal strategy, scope `express`. Existing suite stays green.

## Design Decisions

- The classes that decide spacing and width move into four exported strings in `lib/site.ts` (a plain module, so `node:test` can load it): `CONTAINER_CLASS`, `PAGE_MAIN_CLASS`, `CARD_MAIN_CLASS` and `CARD_CLASS`. Every page, the header and the footer use them. That is what makes the left edges line up (FR3.1), and it lets the tests check the limits once.
  - `CONTAINER_CLASS = 'mx-auto w-full max-w-3xl px-4'`
  - `PAGE_MAIN_CLASS = CONTAINER_CLASS + ' flex flex-col gap-4 py-4 sm:gap-6 sm:py-6'` (homepage and content pages)
  - `CARD_MAIN_CLASS = CONTAINER_CLASS + ' py-4 sm:py-6'` (consent, guide, upload, report)
  - `CARD_CLASS = 'w-full max-w-sm space-y-4 sm:max-w-md'` (the card inside it; left-aligned, top of the area)
- Only the layout wrapper keeps `flex-1`. The page outer div is removed from the homepage and `ContentPage`, `main` loses `flex-1`, `justify-center`, `items-center`, `bg-white` and `bg-zinc-50` (FR1, FR3.2, FR3.3).
- The header inner row becomes `CONTAINER_CLASS + ' flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2'`; the footer inner becomes `CONTAINER_CLASS + ' flex flex-col gap-2 py-4'`, which also fixes the `flex  flex-col` typo (FR2.5, FR5.2). Footer links get `inline-flex min-h-11 items-center sm:min-h-0` so each is at least 44px high below 640px (FR4.3).
- `StepIcon` renders at `h-12 w-12 sm:h-16 sm:w-16`; the homepage steps grid uses `gap-3` (FR4.4). The homepage heading is `text-2xl sm:text-3xl` (FR4.5).
- Only wrapper and spacing classes change on the four app pages; their behaviour (consent, camera, upload, analysis) is not touched (FR5.1).

## Steps

- [x] Step 1: Runner readiness. Verify the existing runner and record the exact command: `node scripts/run-tests.mjs __tests__/layout.test.ts` (the `package.json` `test` script is the person's and is not changed). [NFR4]
- [x] Step 2: Shared classes. In `lib/site.ts` export `CONTAINER_CLASS`, `PAGE_MAIN_CLASS`, `CARD_MAIN_CLASS` and `CARD_CLASS` as above. [FR2.1 to FR2.4, FR3.1, FR3.3]
- [x] Step 3: Test the shared classes. Create `__tests__/layout.test.ts` with tests that parse the constants: `PAGE_MAIN_CLASS` and `CARD_MAIN_CLASS` have no `flex-1`, no `px-16`, `py-` at most 4 below 640px and 6 from `sm:`; `PAGE_MAIN_CLASS` gaps at most 4 and `sm:6`; `px-4` and `max-w-3xl` in `CONTAINER_CLASS`; `CARD_CLASS` uses `space-y-4`, `max-w-sm` and `sm:max-w-md`. Run it. [FR2.1 to FR2.4, FR3.1, FR3.3]
- [x] Step 4: Layout, header and footer. `app/layout.tsx` keeps the one `flex-1` wrapper. `SiteHeader.tsx` and `SiteFooter.tsx` use `CONTAINER_CLASS` and the spacing in the design decisions; footer links get the 44px tap size; fix the footer typo. Keep every `data-testid`. [FR1.2, FR2.3, FR2.5, FR3.1, FR4.2, FR4.3, FR5.2]
- [x] Step 5: Homepage. In `app/page.tsx` remove the outer `div`, use `PAGE_MAIN_CLASS` on `main` with `font-sans`, hero `gap-4`, heading `text-2xl sm:text-3xl`, steps `ol` `gap-3` with 1, 2 and 4 columns, `StepIcon` unchanged in use. Keep `btn-get-started`, `href="/consent"`, `id="how-it-works"`. [FR1, FR2.2, FR3.2, FR4.4, FR4.5, FR5.1]
- [x] Step 6: Content pages and icon. In `ContentPage.tsx` remove the outer div and the white card, use `PAGE_MAIN_CLASS` with `font-sans`, header `gap-2`, sections `gap-2`. `StepIcon.tsx` sizes `h-12 w-12 sm:h-16 sm:w-16`, keeping `<svg` and `aria-hidden="true"`. [FR1, FR2.1, FR2.2, FR3.2, FR4.4, FR5.1]
- [x] Step 7: App pages. In `consent/page.tsx`, `upload/guide/page.tsx`, `upload/page.tsx` and both states of `report/page.tsx` set `main` to `CARD_MAIN_CLASS` and the card wrapper to `CARD_CLASS` (keeping any extra classes the card needs), replace `space-y-6` and `space-y-8` with `space-y-4`, drop `flex-1`, `items-center`, `justify-center` and `py-12`/`py-16`. Do not touch any handler, state or text. [FR1, FR2.4, FR3.3, FR5.1]
- [x] Step 8: Test the pages. In `__tests__/layout.test.ts` add file-text checks: none of `app/page.tsx`, `ContentPage.tsx`, the consent, guide, upload and report pages contains `justify-center`, `flex-1` on a `main`, `bg-zinc-50`, `sm:px-16`, `py-12`, `py-16`, `space-y-6` or `space-y-8`; each uses `CONTAINER_CLASS`-based constants (`PAGE_MAIN_CLASS` or `CARD_MAIN_CLASS`); `layout.tsx` has exactly one `flex-1`; the footer has no double-space `flex  flex-col` and has `min-h-11`; `StepIcon.tsx` has `h-12 w-12` and `sm:h-16 sm:w-16`. Run it. [FR1 to FR4, FR5.2]
- [x] Step 9: Whole-project checks. Run `npx tsc --noEmit`, `npx eslint` on the changed files, `node scripts/run-tests.mjs` (full suite: the existing 47 plus the new ones), and `npm run build`. [NFR3, NFR4]
- [ ] Step 10: Documentation and traceability. Write `code-summary.md` and `traceability.json`. Record the browser checks that were not run (320, 640, 1024, 1440px). [all]

## Assumptions

None. The plan adds no data-model elements.

## Out of Scope

- Wording, links, routes, colours, fonts, `app/globals.css` tokens, the camera and upload behaviour, and the `package.json` `test` script.
- A mobile hamburger menu and the logo.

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
