# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-16
- Commit: d58b719aa48fd1866a016178cd6f0c915e83714c
- Run type: focused scan merged into a STALE store (last built by intent 261216-product-recommendations); this run (intent 261216-recommendations-redesign) deeply analyzed the recommendations page and its components, the report page, the shared components and brand tokens, the catalogue with its validator, the selection and view logic, the image configuration and three tests. Prior prose outside this area preserved; prior analyzed paths not re-read were demoted to shallow.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: recommendations-redesign
fingerprint: 95f146e6751d06ad0bf113801e4245777ff6c396
analyzed:
  paths:
    - app/recommendations/
    - app/report/
    - app/_components/
    - app/globals.css
    - app/layout.tsx
    - lib/recommendations.ts
    - lib/mockRecommend.ts
    - lib/recommend.ts
    - lib/catalogue.ts
    - lib/site.ts
    - data/
    - scripts/validateCatalogue.ts
    - next.config.ts
    - __tests__/recommendations.test.ts
    - __tests__/mockRecommend.test.ts
    - __tests__/layout.test.ts
  components:
    - RecommendationsPage
    - BudgetSelector
    - ProductCard
    - recommendationsView
    - mockRecommend
    - ReportPage
    - RootLayout
    - HowItWorks
    - StepIcon
    - FaceScanIllustration
    - Loader
    - SiteHeader
    - SiteFooter
    - Copyright
    - siteConfig
    - ConsentGuard
    - ContentPage
    - GlobalStyles
    - catalogue
    - catalogueData
    - matching
shallow:
  paths:
    - app/
    - app/api/
    - lib/
    - __tests__/
    - public/
    - package.json
    - lib/ingredientMap.ts
    - lib/explanationGuard.ts
    - lib/pages.ts
    - lib/cameraCapture.ts
    - lib/faceCheck.ts
    - lib/qualityMessages.ts
    - lib/resizeImage.ts
    - lib/consent.ts
    - __tests__/explanationGuard.test.ts
    - __tests__/ingredientMap.test.ts
    - __tests__/site.test.ts
    - __tests__/pages.test.ts
    - __tests__/cameraCapture.test.ts
    - __tests__/consent.test.ts
    - __tests__/qualityMessages.test.ts
    - __tests__/resizeImage.test.ts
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
