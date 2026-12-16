# Code Generation Plan: Footer Links, Header Menu and "How it works" Step Images

## Summary

- Builds: new header menu and footer links, five draft content pages (FAQ, About Us, Terms, Disclaimer, Privacy) and numbered SVG step icons on the homepage
- Touches: `lib/site.ts`, `lib/pages.ts` (new), `app/_components/` (SiteHeader, new ContentPage, new StepIcon), `app/page.tsx`, five new route folders under `app/`, `__tests__/`
- Tests: about 13 `node:test` tests (updates to 4 existing, plus a new `pages.test.ts`), Minimal strategy, test-after

## Inputs

- `inception/requirements-analysis/requirements.md` (FR1 to FR4, NFR1 to NFR5). No Units: this is zero-Unit express work, so there is no `unit-of-work.md`.
- Code knowledge base at `aidlc/spaces/default/codekb/trika-maiverix/`.
- Testing Contract: methodology `test-after`, Minimal strategy, scope `express`. Existing suite stays green.

## Design Decisions

- The links stay in `lib/site.ts` (plain module, no React) so `node:test` can load them. Each link gets an optional `button: true` so the header styling no longer depends on the label text (FR1.3).
- The page text lives in `lib/pages.ts` as plain data (title, intro, sections), so the text and the page list are testable without a browser. One shared server component, `ContentPage`, renders any of them with one `h1`, so the five pages look alike and carry their own heading (FR3).
- Each new route is a static server page (`app/<name>/page.tsx`) with `export const metadata = { title: '<Name> | DailyFace' }`. No client code, so the Privacy page cannot clear consent (FR3.5). It reads no time or request data, so it prerenders under Cache Components (NFR4).
- Step icons are an inline SVG component `StepIcon` (a circle with the number, `aria-hidden`), no image files and no `next/image` (FR4.2, FR4.3). The step title is real text under each icon.
- The Privacy page text reuses `CONSENT_NOTICE` from `lib/consent.ts`, so it cannot drift from the consent page.

## Steps

- [x] Step 1: Runner readiness. Verify the existing runner and record the exact command. `node scripts/run-tests.mjs __tests__/site.test.ts __tests__/pages.test.ts` (the `package.json` `test` script is the person's and is not changed). [NFR5]
- [x] Step 2: Link data. In `lib/site.ts` add `button?: boolean` to `SiteLink`; set `NAV_LINKS` to About Us `/about` (`nav-about`), Privacy `/privacy` (`nav-privacy`), Get started `/consent` (`nav-get-started`, `button: true`); set `FOOTER_LINKS` to FAQ `/faq`, Privacy `/privacy`, About Us `/about`, Terms & Conditions `/terms`, Disclaimer `/disclaimer`, Get Started `/consent`, with test ids `footer-faq`, `footer-privacy`, `footer-about`, `footer-terms`, `footer-disclaimer-link`, `footer-get-started`. The existing `footer-disclaimer` test id stays on the disclaimer sentence. [FR1.1, FR1.2, FR2.1, FR2.2]
- [x] Step 3: Test the link data. Update `__tests__/site.test.ts`: header pairs, footer pairs, the exact order, no Home or How it works in the header, and "every link target is an existing route" (a check that each href has an `app/<path>/page.tsx`, or is `/` or `/consent`). Run it. [FR1.1, FR1.2, FR2.1, FR3.6]
- [x] Step 4: Header. In `app/_components/SiteHeader.tsx` use `link.button` instead of comparing the label. Brand stays a link to `/`. [FR1.2, FR1.3]
- [x] Step 5: Page text. Create `lib/pages.ts` exporting `PAGES` with keys `faq`, `about`, `terms`, `disclaimer`, `privacy`, each `{ title, intro, sections: { heading, body: string[] }[] }`. Content: FAQ with the five questions in FR3.1; About Us as in FR3.2 (no invented contact details); Terms as in FR3.3 with the draft-pending-legal-review line; Disclaimer with `DISCLAIMER` and the accuracy line (FR3.4); Privacy built from `CONSENT_NOTICE` plus a link sentence to the consent page (FR3.5). [FR3.1 to FR3.5]
- [x] Step 6: Test the page text. Create `__tests__/pages.test.ts`: each page has a title and at least one section; FAQ covers the five questions; About names "DailyFace by Trika Technologies" and contains no `@`, no phone-like digits; Terms says it is a draft pending legal review; Disclaimer contains the exact `DISCLAIMER`; Privacy contains every `CONSENT_NOTICE` line. Run it. [FR3.1 to FR3.5]
- [x] Step 7: Page shell and routes. Create `app/_components/ContentPage.tsx` (one `h1`, intro, sections, readable light and dark colours, `max-w-3xl`, no sideways scroll). Create `app/faq/page.tsx`, `app/about/page.tsx`, `app/terms/page.tsx`, `app/disclaimer/page.tsx`, `app/privacy/page.tsx`, each rendering `ContentPage` from `PAGES` with `metadata.title` of the form "<Name> | DailyFace". The Privacy page includes a real `<Link href="/consent">` to the consent page. [FR3, NFR1, NFR2, NFR3]
- [x] Step 8: Test the routes. In `__tests__/pages.test.ts` add file-text checks: each of the five route files exists, has `metadata` with "| DailyFace", renders `ContentPage`; `app/privacy/page.tsx` has no `'use client'`, no `clearConsent` and links to `/consent`. Run it. [FR3, FR3.5, FR3.6]
- [x] Step 9: Step icons. Create `app/_components/StepIcon.tsx` (inline SVG circle with the number 1 to 4, `aria-hidden="true"`, `focusable="false"`, zinc colours with `dark:` variants). In `app/page.tsx` replace the text list with an `<ol>` of four `<li>` items in a wrapping row (`flex flex-wrap` / grid of 1, 2 then 4 columns), each with `StepIcon` over the step title text, `data-testid="how-step-<n>"`. Keep `section#how-it-works` and the heading. [FR4.1 to FR4.5]
- [x] Step 10: Test the homepage steps. Update the homepage test in `__tests__/site.test.ts`: `app/page.tsx` still has `id="how-it-works"`, `btn-get-started`, uses `StepIcon`, has no `list-decimal`; `StepIcon.tsx` has `aria-hidden` and no `<img` or `next/image`. Run it. [FR4.1 to FR4.4]
- [x] Step 11: Whole-project checks. Run `npx tsc --noEmit`, `npx eslint` on changed files, the full suite `node scripts/run-tests.mjs`, and `npm run build` (new routes prerender). [NFR4, NFR5]
- [ ] Step 12: Documentation and traceability. Write `code-summary.md` and `traceability.json` (FR and NFR rows with their target files). Record the browser checks that were not run. [all]

## Assumptions

None. The plan adds no data-model elements.

## Out of Scope

- The `package.json` `test` script (the person's file; `npm test` still fails on Node 26 for the reason recorded earlier).
- Consent, upload, guide and report pages; the consent page keeps clearing consent when it opens.
- The logo graphic, a mobile hamburger menu, and legal review of the draft text.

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
