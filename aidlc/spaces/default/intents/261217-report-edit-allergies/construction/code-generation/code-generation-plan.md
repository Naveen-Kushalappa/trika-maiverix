# Code Generation Plan — Allergies and edit on the report page

## Summary

- Builds: an "Edit details and allergies" panel on the report page (skin type, wrong concerns, allergies) whose edits are applied before products are matched, and an optional `allergies` list on `POST /api/recommend` that removes products containing a flagged ingredient
- Touches: new `lib/userEdits.ts`; edits to `lib/recommend.ts` (`candidates` takes the allergies), `lib/recommendInput.ts`, `lib/recommendService.ts`, `lib/recommendClient.ts`, `app/report/page.tsx`, `app/recommendations/page.tsx`, `app/upload/page.tsx` (clears old edits on a new analysis), `SPEC.md` (§15 row only); no new dependency
- Tests: about 12 `node:test` cases: new `__tests__/userEdits.test.ts`, allergy cases added to the recommend, input, client and service tests, and an end-to-end allergy case through the route logic on the real catalogue; the rules tests are written first and seen failing

Design inputs: `requirements.md` (FR1 to FR4, NFR1 to NFR4), `lib/recommend.ts`, `lib/recommendInput.ts`, `lib/recommendService.ts`, `lib/recommendClient.ts`, the report and recommendations pages. A working earlier version exists on the local branch `backup/all-four-features` and is the reference, not a blind copy.

## Assumptions

- **Test order.** `lib/userEdits.ts` and the allergy filter in `candidates` are pure rules code about what is safe to recommend, so their tests are written first and seen failing; the pages are checked after they are written, in a browser.
- **No data-model change.** `analysis` in SPEC §8 is unchanged. `allergies` is a new optional top-level field of the recommend request only, validated against a closed list in `lib/userEdits.ts`; nothing about it is stored.
- **`recommendInput.ts` stays a server module** and imports only the pure `userEdits.ts`, which the report page also imports, so no server code reaches the browser.

## Steps

- [x] Step 1: Project structure and reading. Confirm `lib/userEdits.ts` does not exist; read the client-component notes in `node_modules/next/dist/docs/` for the page edits; re-read the files in Touches as the patterns to follow.
- [x] Step 2: Test runner readiness. Record and run `node scripts/run-tests.mjs __tests__/userEdits.test.ts __tests__/recommend.test.ts __tests__/recommendInput.test.ts __tests__/recommendClient.test.ts __tests__/recommendService.test.ts`; it must start (the new cases failing is expected at first).
- [x] Step 3: Write the tests first (plain `test()` calls, `node:assert/strict`, relative imports with `.ts`): `__tests__/userEdits.test.ts` (FR4.1: apply skin type and removed concerns to a copy without changing the original; no edits keeps everything; unreadable or unknown saved values mean no edits; allergy cleaning keeps known ids once in list order; every allergy option is a real ingredient id used by the catalogue or the ingredient map); allergy cases in `__tests__/recommend.test.ts` (FR3.2: a flagged ingredient is never in a candidate, a flagged fragrance drops non-fragrance-free products, every skin type and budget tier on the real catalogue); in `__tests__/recommendInput.test.ts` (FR3.1: `allergies` is cleaned, unknown values dropped, absent gives an empty list, the cleaned analysis is unchanged); in `__tests__/recommendClient.test.ts` (FR2.2: the request carries `allergies` only when some are given); in `__tests__/recommendService.test.ts` (FR3.3: different allergies never share a cache entry, and the allergies are not in the prompt).
- [x] Step 4: Run the Step 2 command and see the new cases fail (keep the failing output in `code-summary.md`).
- [x] Step 5: Implement `lib/userEdits.ts` (named exports: `ALLERGENS`, `EDITS_KEY`, `UserEdits`, `cleanAllergies`, `readEdits`, `hasEdits`, `applyEdits`); give `candidates` in `lib/recommend.ts` a fourth optional `allergies` argument merged into the avoided set; make `lib/recommendInput.ts` return a cleaned `allergies` list; pass it through `lib/recommendService.ts` (candidates and the cache key); let `lib/recommendClient.ts` send it. Run the Step 2 command until everything passes.
- [x] Step 6: Edit `app/report/page.tsx` (FR1): the "Edit details and allergies" button and panel only with an AI result, skin type buttons, concern checkboxes, the allergy checkboxes, Save, Cancel and Reset, the edited view of the report (edited tag, allergy pills, removed-concerns line, rows and concerns without removed ones), saving to `sessionStorage` key `df_edits` through functional state updates. Edit `app/recommendations/page.tsx` to read the edits, apply them with `applyEdits`, and send the allergies; edit `app/upload/page.tsx` to remove `df_edits` when a new analysis is stored (FR2.1). Tailwind classes only, brand teal, 44 px controls, `data-testid` attributes on the button, panel, options and save, cancel and reset.
- [ ] Step 7: Run `npm test && npm run lint && npm run build` and `npx tsc --noEmit`; all existing tests stay green. Grep `.next/static` for `GEMINI_API_KEY`, `GROQ_API_KEY`, `generativelanguage` and `api.groq.com`: none. Check by hand in a browser: open the panel on a saved analysis, save a different skin type, one removed concern and two allergies, see the edited report, open the recommendations and confirm no product has a flagged ingredient.
- [ ] Step 8: Add the SPEC §15 row; write `code-summary.md` and `traceability.json` (every FR and NFR ID of `requirements.md`, each pointing at one existing file).

## Coverage

The 80% line-coverage floor is waived by the team for this hackathon and the project has no coverage tool, so no figure is reported. Every new rule has a test; the pages are checked by hand because pages have no automated tests.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "ordering": "For the pure rules modules (B2, B3, B6) we write the `node:test` cases first, run them and see them fail, then implement the module until they pass; for every other module we implement it first, then write and run its tests before opening the PR.",
  "scope": "express",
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
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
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
  "input_sha256": "sha256:177dbe5b8a5f9632104bc96a101c661dc9cbb9a56923b0f35ea3cfa0c7e90c10",
  "contract_sha256": "sha256:770fc2a6bd2086bebf9e71e0cc71ead74d511cdf547e1b9c56a0e07360a315b1"
}
```
