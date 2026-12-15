# Code Generation Plan: Consent Before Photo Upload

## Summary

- Builds: a `/consent` page, a small consent module, and a consent check on every entry to photo upload
- Touches: `lib/consent.ts` (new), `app/consent/page.tsx` (new), `app/_components/ConsentGuard.tsx` (new), `app/upload/page.tsx`, `app/upload/guide/page.tsx`, `app/report/page.tsx`, `app/page.tsx`, `__tests__/consent.test.ts` (new)
- Tests: 9 unit tests (`node:test`, no new dependencies) on the consent rules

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

## Assumptions

- The landing page `app/page.tsx` is still the create-next-app template and has no start button. Step 7 adds one "Get started" link to `/consent` there, and nothing else on that page changes. Needed so FR3.3 has an entry point. A full landing page stays out of scope.
- Consent lives in `sessionStorage` under the key `df_consent` as `{ version, at }`. No new data store is added.

The data layer, repository layer and API layer have no work in this plan: the app has no database, and `/api/analyze` is a stub that stays as it is. Consent is checked in the browser only.

## Steps

- [x] Step 1: Project structure. Create `app/consent/` and `app/_components/`. No config files change. (FR1.1)
- [x] Step 2: Verify the existing test runner. `npm test` runs `node --experimental-transform-types --test '__tests__/**/*.test.ts'`. Unit-scoped command for this work: `node --experimental-transform-types --test __tests__/consent.test.ts`. (NFR4)
- [x] Step 3: Data model: none (no storage beyond one `sessionStorage` entry, covered in Step 4).
- [x] Step 4: Business logic, implement `lib/consent.ts`, pure functions that take a storage object so they run in `node:test`: `CONSENT_KEY = 'df_consent'`, `NOTICE_VERSION = 'v1'`, `giveConsent(storage, now)` (stores `{ version, at }`), `hasConsent(storage)` (true only for a well-formed entry with the current version), `clearConsent(storage)`, and `CONSENT_NOTICE` (the notice lines). (FR1.2, FR1.3, FR2.1, FR2.2, FR2.3, NFR4)
- [x] Step 5: Business logic tests. Write `__tests__/consent.test.ts` and run it. 9 tests: give then has (FR2.1); has is false when empty (FR3.1); has is false for malformed JSON (edge); has is false for an old notice version (edge); clear removes consent (FR2.2); entry carries time and version (FR2.3); notice states analysis-only use, no storage and not-medical-advice (FR1.2); notice has no opt-in or withdraw wording (FR1.5, FR1.6); give does not overwrite other keys such as `df_analysis` (NFR1).
- [x] Step 6: Frontend behavior, implement:
  - `app/consent/page.tsx` (client): clears any earlier consent on load; shows the notice from `CONSENT_NOTICE`; an unticked, labelled checkbox "I agree"; Continue disabled until ticked; Continue calls `giveConsent` then goes to `/upload/guide`; `data-testid` on checkbox and button. (FR1.1, FR1.4, FR2.1, FR3.4, NFR2, NFR3)
  - `app/_components/ConsentGuard.tsx` (client): checks `hasConsent` on load; sends the user to `/consent` with `router.replace` when missing; shows nothing until the check passes. (FR3.1)
  - `app/upload/guide/page.tsx`: wrap the page content in `ConsentGuard`; replace the privacy sentence with "How your photo is used is explained on the consent page." and keep the page a server component. (FR3.1, FR4.1)
  - `app/upload/page.tsx`: wrap in `ConsentGuard`; add a `requireConsent()` check at the start of `handleOpenCamera`, the file chooser buttons, `handleFile`/`handleFileChange` and `handleSubmit` that goes to `/consent` and stops when consent is missing; call `clearConsent` right before the `/api/analyze` request is sent. (FR2.2, FR3.1, FR3.2)
  - `app/report/page.tsx`: change both "Start over" and "Analyse another photo" links to `/consent`. (FR3.3)
  - `app/page.tsx`: add one "Get started" link to `/consent`. (FR3.3)
- [x] Step 7: Frontend behavior tests: no DOM test tooling exists and none is added (no new dependencies). The page behaviour is covered by the consent rules tests in Step 5 plus manual checks listed in `unit-test-instructions.md`. (NFR3, NFR4)
- [x] Step 8: Environment/build configuration: none. Run `npm run lint` and `npm run build` in Build and Test.
- [ ] Step 9: Documentation and traceability: write `code-summary.md` and `traceability.json` for FR1 to FR4 and NFR1 to NFR4. (all)
