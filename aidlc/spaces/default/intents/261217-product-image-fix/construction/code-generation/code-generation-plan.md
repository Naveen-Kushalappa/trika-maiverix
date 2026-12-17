## Summary

- Builds: extends `productImageSrc` to accept `https://` URLs and adds `images.remotePatterns` to `next.config.ts`
- Touches: `lib/recommendations.ts`, `next.config.ts`, `__tests__/recommendations.test.ts`
- Tests: 1 updated existing test + 1 new targeted regression in `__tests__/recommendations.test.ts`

---

## Plan

### Step 1: Verify test runner

Confirm `node --experimental-transform-types --test '__tests__/recommendations.test.ts'` runs from the workspace root and exits non-zero on failure.

- [x] Step 1: Run `node --experimental-transform-types --test '__tests__/recommendations.test.ts'` and confirm it passes (all existing tests green before any change).

### Step 2: Fix `productImageSrc` in `lib/recommendations.ts`

The existing `IN_APP_PATH` guard rejects all `https://` URLs. Add an `EXTERNAL_URL` constant and extend the return condition to also accept them.

Change at lines 96–104:

```typescript
const IN_APP_PATH = /^\/(?![/\\])[^\s?]*$/;
const EXTERNAL_URL = /^https?:\/\//;

export function productImageSrc(product: Pick<CatalogueProduct, 'image_url'>): string | null {
  const url = product.image_url;
  return url && (IN_APP_PATH.test(url) || EXTERNAL_URL.test(url)) ? url : null;
}
```

- [x] Step 2: Edit `lib/recommendations.ts` — add `EXTERNAL_URL` constant and update `productImageSrc` condition.

### Step 3: Add `images.remotePatterns` to `next.config.ts`

Next.js 16 requires explicit allowlist entries before it will serve images from external hosts. All 13 CDN/brand hostnames found in `data/catalogue.json` must be added.

- [x] Step 3: Edit `next.config.ts` — add `images: { remotePatterns: [...] }` with the 13 host entries: `scdn.speedsize.com`, `www.cetaphil.in`, `www.ceraveindia.com`, `images.ctfassets.net`, `www.laroche-posay.co.in`, `theordinary.com`, `plumgoodness.com`, `www.dotandkey.com`, `www.paulaschoice.in`, `www.cosrx.com`, `onemg.gumlet.io`, `images-static.nykaa.com`, `www.reequil.com`.

### Step 4: Update `__tests__/recommendations.test.ts` — targeted regression

The test at line 141–158 currently asserts that `https://host/x.png` and `http://host/x.png` return null (old behaviour). After the fix they must return the URL. Update that test and add one new test that explicitly covers the fixed behaviour.

- [x] Step 4a: In the existing "returns null for anything but a plain path inside the app" test, remove `'https://host/x.png'` and `'http://host/x.png'` from the rejected list.
- [x] Step 4b: Add a new test: `'productImageSrc returns an https:// URL unchanged (image-fix regression)'` covering both `https://` and `http://` external URLs.

### Step 5: Run the full test suite

- [x] Step 5: Run `npm test && npm run lint && npm run build` and confirm all pass.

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
