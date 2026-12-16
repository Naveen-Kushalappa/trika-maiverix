# Developer Code Scan: trika-maiverix (focused scan for intent ingredient-map)

- Snapshot commit: dde73a9d85cfb29b60c29d061b80bfd47f549696
- Breadth: focused (lib/, __tests__/, package.json, tsconfig.json, SPEC.md)
- Depth: Standard

## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply**:
  - lib/
  - __tests__/
  - package.json
  - tsconfig.json
  - SPEC.md
- **Skimmed only**:
  - app/ (directory listing, import statements and top-level type declarations only)
  - public/ (directory listing only: five boilerplate SVGs)
  - PLAN.md (searched for task B2/B3/ingredient references only)
  - .gitignore (read to apply ignore rules; not analyzed as source)
- **Left out**:
  - node_modules/

### Packages Found
- dailyface — Next.js web application (single package, no workspaces) — TypeScript — consumer skin-analysis prototype "Daily Face"

### Build System
- **Type**: npm + Next.js 16 CLI (Turbopack); tests run on Node's built-in runner with type stripping
- **Config Files**: package.json, tsconfig.json (next.config.ts, eslint.config.mjs present but not re-read this run)
- **Build Dependencies**: `npm test` = `node --experimental-transform-types --test '__tests__/**/*.test.ts'` (no build step, no transpiler package); `dev`/`build`/`start` call `node node_modules/next/dist/bin/next` directly

### APIs Discovered
- Internal TypeScript module API — lib/qualityMessages.ts — 2 constants (`QUALITY_MESSAGES`, `FACE_CHECK_MESSAGES`), 2 types (`PhotoQualityReason`, `FaceCheckError`)
- Internal TypeScript module API — lib/resizeImage.ts — 2 functions (`calcScale`, `resizeImage`)
- Internal TypeScript module API — lib/faceCheck.ts — 1 function (`checkFace`), 1 type (`FaceCheckResult`)
- Internal TypeScript module API — lib/cameraCapture.ts — 4 functions (`isCameraSupported`, `openCamera`, `captureFrame`, `stopStream`); new since the store was built
- HTTP route (skimmed only) — app/api/analyze/route.ts — POST /api/analyze (stub)
- Data contract (spec only, no code) — SPEC.md §8 analysis JSON; §9 catalogue item shape and concern→ingredient map; §10 recommendation algorithm; §11 API table
- Not present in code: `lib/ingredientMap.ts`, a catalogue JSON file, any typed `ConcernType` union, zod schemas (task A1)

### Frameworks & Libraries
- next — 16.5.1 — app framework (App Router)
- react / react-dom — 19.3.1 — UI
- @mediapipe/tasks-vision — ^1.4.0 — browser face detection (lib/faceCheck.ts only)
- tailwindcss + @tailwindcss/turbopack — 4.3.3 — styling
- typescript — ^5 — type checking only (`noEmit: true`)
- eslint ^10 + eslint-config-next 16.5.1 — linting
- @types/node ^20, @types/react ^19, @types/react-dom ^19 — typings
- node:test, node:assert/strict — built-in — test runner and assertions

### Test Coverage
- **Test Directories**: __tests__/ (flat; one `<module>.test.ts` per lib module)
- **Test Frameworks**: node:test with node:assert/strict; tests import lib modules by relative path with explicit `.ts` extension (`../lib/x.ts`), enabled by `allowImportingTsExtensions`
- **Coverage Config**: absent
- Files and cases: qualityMessages.test.ts (7 generated cases, loops over spec §8 reason codes), resizeImage.test.ts (5 cases on `calcScale`), cameraCapture.test.ts (6 cases; mocks `navigator` via `Object.defineProperty` and `OffscreenCanvas` on `globalThis`, restores in `finally`). Total 18 test cases. lib/faceCheck.ts has no tests.

### Code Quality Indicators
- **Linting**: ESLint 10, eslint.config.mjs (not re-read this run; prior store records next core-web-vitals + typescript presets)
- **CI/CD**: none found
- **Documentation**: README.md, SPEC.md, PLAN.md present; lib modules carry short header or JSDoc comments; spec-section cross-reference comments (`// Reason codes from spec section 8`); `ponytail:` comments mark deliberate simplifications

### Technical Debt Signals
- SPEC.md §9 ingredient map is explicitly unreviewed ("a starting point, not a reviewed reference") — SPEC.md line 197
- SPEC.md §9 map rows do not align 1:1 with §8 concern types: three rows merge two keys (`oiliness / enlarged pores`, `dark spots / pigmentation`, `redness / sensitivity`), and "sensitivity" is not a §8 concern type but maps to `sensitivity_flags` — SPEC.md lines 186-194
- SPEC.md §9 avoid column mixes ingredient names with classes and formats that are not ingredients: "heavy oils, comedogenic ingredients", "heavy creams", "alcohol-heavy formulas", "(avoid strong actives if sensitive)", "strong acids", "high-strength retinol" — SPEC.md lines 188-193
- SPEC.md §9 lists `adapalene*` with a footnote that prescription-strength items are excluded from the catalogue — SPEC.md lines 188, 196
- SPEC.md contains two `## 16. Open decisions` sections and stray AIDLC-log table rows between them — SPEC.md lines 283-301
- No shared type for §8 concern types: app/report/page.tsx line 6 types `Concern.type` as `string`; only photo-quality reasons are typed (lib/qualityMessages.ts)
- .gitignore begins with an unresolved merge-conflict marker line `<<<<<<< HEAD` (line 1); no matching `=======`/`>>>>>>>` seen
- lib/faceCheck.ts loads WASM from `@latest` on jsDelivr (unpinned) — lib/faceCheck.ts line 10
- No coverage tooling; no CI

## Handoff Summary
- **Intent-relevant finding**: The concern→ingredient source for task B2 is SPEC.md §9 lines 184-197; the concern keys it must cover are the nine §8 values at SPEC.md line 149 (`acne`, `dark_spots`, `pigmentation`, `enlarged_pores`, `dryness`, `oiliness`, `fine_lines`, `redness`, `dark_circles`). The only existing canonical ingredient ID convention is snake_case in the §9 catalogue example (`"key_ingredients": ["salicylic_acid", "niacinamide"]`, SPEC.md line 174). §10 steps 1-2 (SPEC.md lines 204-206) consume the map as unions of look-for and avoid IDs per concern, plus `fragrance` added to avoid when `sensitivity_flags` contains `redness` or `irritation`. PLAN.md line 36 names the expected exports `lookFor`/`avoid` per concern and marks the map unreviewed; B3 (PLAN.md line 49) depends on it. The house pattern to follow is lib/qualityMessages.ts: a pure, dependency-free module exporting string-union types and `Record<Union, ...>` constants, tested by looping over spec values in __tests__/qualityMessages.test.ts.
- **Risks / follow-up**: (1) No `ConcernType` union exists yet (zod contract task A1 is not done), so B2 must define or co-locate one and A1 must later reuse it rather than duplicate it. (2) The §9 rows that merge keys must be split into per-concern entries, and the vague avoid classes ("heavy oils", "comedogenic ingredients", "heavy creams", "alcohol-heavy formulas", "strong acids", "high-strength retinol", "strong actives if sensitive") need a decision on canonical IDs or exclusion; `heavy creams` is a product format, not an ingredient. (3) `adapalene` is prescription-strength and excluded from the catalogue; decide whether it stays in the look-for list. (4) "sensitivity" in the redness row overlaps §10's fragrance rule driven by `sensitivity_flags`. (5) Tests must follow the existing runner: `__tests__/ingredientMap.test.ts`, `node:test`, relative import with `.ts` extension, no new dependencies. (6) The map is explicitly unreviewed in both SPEC.md and PLAN.md.
