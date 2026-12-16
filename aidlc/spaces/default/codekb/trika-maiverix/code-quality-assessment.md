# Code Quality Assessment — trika-maiverix (Daily Face)

## Test Coverage

| Metric | Value |
|---|---|
| Test framework | Node.js built-in `node:test` + `node:assert/strict` |
| Test files | 4 (`cameraCapture`, `qualityMessages`, `resizeImage`, `site`), flat in `__tests__/` |
| Test command | `npm test` = `node --experimental-transform-types --test '__tests__/**/*.test.ts'`; `scripts/run-tests.mjs` is an unwired alternative runner |
| Coverage tooling | None configured; coverage % unknown |

**Tested**: pure `lib/` logic — quality/face-check message maps, `calcScale` boundaries, camera-capture helper.

**Not tested**:
- `lib/faceCheck.ts` (needs browser globals)
- All pages (`app/upload/page.tsx`, `app/report/page.tsx`, guide, landing) and `app/api/analyze/route.ts`
- No DOM or React test tooling (no jsdom, no Testing Library); no integration tests. A consent feature is automatically testable only as a pure `lib/` module (e.g. a consent-state helper); checkbox gating and redirects are manual unless tooling is added, which conflicts with "zero new dependencies" (SPEC §15).

`__tests__/site.test.ts` (8 tests) asserts: NAV_LINKS exactly Home `/`, How it works `/#how-it-works`, Privacy `/consent`, Get started `/consent`; FOOTER_LINKS exactly Home `/`, Get started `/consent`; copyrightLine(2026); DISCLAIMER text; APP_NAME/APP_DESCRIPTION; all hrefs internal; page.tsx source has no starter content and keeps `btn-get-started` and `href="/consent"`; layout.tsx contains `<SiteHeader` and `<SiteFooter`. Changing links requires updating these assertions.

## Linting and Types

- ESLint 10 flat config (`eslint.config.mjs`, Next core-web-vitals + typescript); `npm run lint`; no CI enforcement.
- Inline disables: `react-hooks/set-state-in-effect`, `@next/next/no-img-element` (preview `<img>` with object URL).
- TypeScript strict, `noEmit`, `isolatedModules`, `allowImportingTsExtensions`, `@/*` alias.

## Documentation Quality

- `README.md`: good (run steps, structure table, AI-DLC workflow) but "Where things live" is stale (lists 3 `lib/` helpers, omits `cameraCapture`).
- `SPEC.md`: thorough; ends with a duplicated §15 table and §16 (PLAN task T-I covers the cleanup).
- `PLAN.md`, `tasks.csv`: detailed task IDs and dependencies. `lib/` has partial doc comments.

## CI/CD

None (no `.github/`, no pipeline files, no Dockerfile). Manual check per README: `npm test && npm run lint && npm run build`. Deployment (E1) not started.

## Technical Debt

Prior consent-gap items (no consent gate, ungated routes, bypassing links) are resolved: `/consent`, `ConsentGuard` and `lib/consent.ts` exist (seen in scan 2026-12-16).

| Debt Item | Severity | Location | Planned fix |
|---|---|---|---|
| `df_analysis` written before `usable` check | Low | `app/upload/page.tsx:134-135` | None |
| /api/analyze is a stub, unauthenticated, consent-unaware | High | `app/api/analyze/route.ts` | Tasks A2-A4 |
| Header/footer/homepage built (dailyface-homepage); still default favicon and `body` Arial overrides Geist; no logo; How it works is text only with no step images; no FAQ/About/Terms/Disclaimer pages; SiteHeader styles the CTA by matching label `'Get started'` | Medium | `app/globals.css`, `public/`, `app/page.tsx`, `SiteHeader.tsx:26` | Intent 261216-footer-menu-steps |
| Inconsistent brand spelling ("Daily Face" in report, `dailyface` in package) | Low | `app/report/page.tsx:97`, `package.json` | Intent 261216-dailyface-homepage |
| /api/recommend not implemented | High | (absent) | Tasks B3, B4 |
| No zod contract validation | Medium | upload page, API route | Task A1 |
| MediaPipe from CDN, unpinned `@latest`, no fallback | Medium | `lib/faceCheck.ts` | None |
| No coverage instrumentation; no CI | Low | `package.json` | E1 (deploy only) |
| Singleton MediaPipe detector in module scope | Low | `lib/faceCheck.ts` | Accepted (ponytail) |
| README structure table stale | Low | `README.md` | None |

### Recommendations Debt (product-recommendations scan, 2026-12-16)

Test files are now 9 (about 83 `test(` cases): adds `consent`, `explanationGuard`, `ingredientMap`, `layout`, `pages`. `ingredientMap.test.ts` is the largest (450 lines). No test of `data/catalogue.json` beyond the `validate:catalogue` script; no route-handler tests.

| Debt Item | Severity | Location |
|---|---|---|
| Selection functions (`candidates`, `score`, `pickByStep`) and `/api/recommend` absent | High | PLAN B3 rest, B4 |
| No shared analysis type or validator; report types are `string`-loose | Medium | `app/report/page.tsx:6-15`, PLAN A1 |
| Catalogue ingredient strings are not canonical IDs (`peptide_complex`, `vitamin_e`, `ceramide_np`); `key_ingredients: string[]` untied from `IngredientId` | Medium | `data/catalogue.json`, `lib/catalogue.ts` |
| Ingredient map flagged unreviewed (`INGREDIENT_MAP_REVIEWED = false`); catalogue prices and INCI lists approximate | Medium | `lib/ingredientMap.ts`, `data/CATALOGUE_NOTES.md` |
| SPEC §8 JSON omits `summary` that §11 and the stub return | Low | SPEC.md, `app/api/analyze/route.ts` |
| Disclaimer wording "Daily Face" (report) vs "DailyFace" (`DISCLAIMER`) | Low | `app/report/page.tsx`, `lib/site.ts` |
| Only 4 premium products in the catalogue; a tier filter can leave a step empty | Low | `data/catalogue.json` |

### Spacing / Responsiveness Debt (responsive-spacing scan, 2026-12-16)

| Debt Item | Severity | Location |
|---|---|---|
| `flex-1` stacked on layout div, page outer div and main; short pages stretch | Medium | `app/layout.tsx:31`, `app/page.tsx:7-8`, `ContentPage.tsx:14-17` |
| `justify-center` + `py-16` centres narrow cards in a tall area (blank bands) | Medium | consent, upload/guide, upload, report-empty `main` |
| Double background `bg-zinc-50` outer + `bg-white` main | Low | `app/page.tsx:7-8`, `ContentPage.tsx:14-17` |
| Header/footer `px-4` vs page `px-6 sm:px-16`; no `max-w-` on header, footer, home main | Medium | `SiteHeader.tsx:10`, `SiteFooter.tsx:12`, `app/page.tsx:8` |
| Typo `flex  flex-col` | Low | `SiteFooter.tsx:12` |
| No `md:` breakpoints; fixed 64px StepIcon; `max-w-sm` on all app pages | Low | pages, `StepIcon.tsx` |

Test safety: `site.test.ts` and `pages.test.ts` match source literals only (`btn-get-started`, `href="/consent"`, `id="how-it-works"`, `<StepIcon`, `<svg`, `aria-hidden="true"`, `<SiteHeader`, `<SiteFooter`, `<ContentPage`, `export const metadata`); no class-name assertions.
