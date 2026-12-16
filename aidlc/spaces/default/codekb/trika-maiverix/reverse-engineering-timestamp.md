# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-16
- Commit: 30c21e70c739e116fa55b5581ca9f3d960c220a8
- Run type: focused scan merged into a STALE store (last built by intent 261216-responsive-spacing); this run (intent 261216-product-recommendations) deeply analyzed the report page, the analyze route stub, brand tokens, the catalogue/ingredient-map/explanation-guard modules, site layout constants and three tests, plus SPEC sections 6 to 12. Prior prose outside this area preserved; prior analyzed paths not re-verified were demoted to shallow.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: product-recommendations
fingerprint: e262a93794f6f071a96155b7206bba67d8e09246
analyzed:
  paths:
    - app/api/
    - app/report/
    - app/globals.css
    - lib/catalogue.ts
    - lib/ingredientMap.ts
    - lib/explanationGuard.ts
    - lib/site.ts
    - __tests__/explanationGuard.test.ts
    - __tests__/ingredientMap.test.ts
    - __tests__/layout.test.ts
  components:
    - AnalyzeAPIRoute
    - ReportPage
    - GlobalStyles
    - siteConfig
    - catalogue
    - ingredientMap
    - explanationGuard
shallow:
  paths:
    - app/
    - lib/
    - __tests__/
    - public/
    - package.json
    - next.config.ts
    - lib/pages.ts
    - __tests__/site.test.ts
    - __tests__/pages.test.ts
    - lib/cameraCapture.ts
    - lib/faceCheck.ts
    - lib/qualityMessages.ts
    - lib/resizeImage.ts
    - lib/consent.ts
    - __tests__/cameraCapture.test.ts
    - __tests__/consent.test.ts
    - __tests__/qualityMessages.test.ts
    - __tests__/resizeImage.test.ts
    - data/
    - scripts/
    - tsconfig.json
    - eslint.config.mjs
    - SPEC.md
    - PLAN.md
    - tasks.csv
    - README.md
    - package-lock.json
    - .gitignore
    - .gitattributes
    - LICENSE
```
