# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-16
- Commit: 765b18cccd775853524841b000aa63a4fde6f898
- Run type: focused scan merged into a STALE store (last built by intent 261216-recommendations-redesign); this run (intent 261216-provider-recommend-api, PLAN B4) deeply analyzed the matching and guard modules, the mock and view logic, the recommendations page and its two components, the existing route handler, the catalogue data, package.json and four tests. Prior prose outside this area preserved; prior analyzed paths not re-read were demoted to shallow.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: provider-recommend-api
fingerprint: 0c86201d5f1f7aa178ea0e3d3d39979674d4cb41
analyzed:
  paths:
    - lib/recommend.ts
    - lib/recommendations.ts
    - lib/mockRecommend.ts
    - lib/catalogue.ts
    - lib/ingredientMap.ts
    - lib/explanationGuard.ts
    - app/api/
    - app/recommendations/
    - app/_components/BudgetSelector.tsx
    - app/_components/ProductCard.tsx
    - data/
    - package.json
    - __tests__/mockRecommend.test.ts
    - __tests__/recommend.test.ts
    - __tests__/explanationGuard.test.ts
    - __tests__/recommendationsPage.test.ts
  components:
    - RecommendationsPage
    - BudgetSelector
    - ProductCard
    - recommendationsView
    - mockRecommend
    - AnalyzeAPIRoute
    - catalogue
    - catalogueData
    - ingredientMap
    - matching
    - explanationGuard
shallow:
  paths:
    - app/report/
    - app/_components/
    - app/globals.css
    - app/layout.tsx
    - app/
    - lib/
    - lib/site.ts
    - lib/pages.ts
    - lib/cameraCapture.ts
    - lib/faceCheck.ts
    - lib/qualityMessages.ts
    - lib/resizeImage.ts
    - lib/consent.ts
    - __tests__/
    - __tests__/recommendations.test.ts
    - __tests__/layout.test.ts
    - __tests__/site.test.ts
    - __tests__/pages.test.ts
    - __tests__/ingredientMap.test.ts
    - __tests__/cameraCapture.test.ts
    - __tests__/consent.test.ts
    - __tests__/qualityMessages.test.ts
    - __tests__/resizeImage.test.ts
    - scripts/validateCatalogue.ts
    - scripts/
    - next.config.ts
    - public/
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
