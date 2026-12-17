# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-17
- Commit: a80ea8f1e212958be6ea1dfe5f21de7f875f0d20
- Run type: focused scan merged into an UNVERIFIED store (last built by intent 261216-provider-recommend-api at 765b18c). This run (intent 261217-real-analyze-endpoint, PLAN A3, A4, A5) deeply analyzed the analyze route stub, the upload and report pages, the browser face check, the provider layer and recommend service that B4 added, the request-size helper, the quality messages and resize helper, package.json and two tests. Prior prose outside this area preserved; B4 facts that were stale (the route and provider layer now exist, `lib/mockRecommend.ts` is gone) were corrected where this run re-read the code. Prior analyzed paths not re-read were demoted to shallow.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: real-analyze-endpoint
fingerprint: f74bcb39dcf4adf83b12ff3fbeb05b0cb3184c90
analyzed:
  paths:
    - app/api/
    - app/upload/page.tsx
    - app/report/page.tsx
    - lib/llm/
    - lib/qualityMessages.ts
    - lib/resizeImage.ts
    - lib/readLimited.ts
    - lib/recommendService.ts
    - lib/recommendInput.ts
    - lib/faceCheck.ts
    - package.json
    - __tests__/recommendSecurity.test.ts
    - __tests__/qualityMessages.test.ts
  components:
    - AnalyzeAPIRoute
    - RecommendAPIRoute
    - UploadPage
    - ReportPage
    - faceCheck
    - qualityMessages
    - resizeImage
    - readLimited
    - recommendService
    - recommendInput
    - llmProviderLayer
shallow:
  paths:
    - lib/recommend.ts
    - lib/recommendations.ts
    - lib/recommendWhy.ts
    - lib/recommendClient.ts
    - lib/catalogue.ts
    - lib/ingredientMap.ts
    - lib/explanationGuard.ts
    - lib/consent.ts
    - lib/site.ts
    - lib/pages.ts
    - lib/cameraCapture.ts
    - lib/
    - app/recommendations/
    - app/_components/BudgetSelector.tsx
    - app/_components/ProductCard.tsx
    - app/_components/
    - app/globals.css
    - app/layout.tsx
    - app/
    - data/
    - public/
    - __tests__/recommend.test.ts
    - __tests__/explanationGuard.test.ts
    - __tests__/recommendationsPage.test.ts
    - __tests__/recommendations.test.ts
    - __tests__/layout.test.ts
    - __tests__/site.test.ts
    - __tests__/pages.test.ts
    - __tests__/ingredientMap.test.ts
    - __tests__/cameraCapture.test.ts
    - __tests__/consent.test.ts
    - __tests__/resizeImage.test.ts
    - __tests__/readLimited.test.ts
    - __tests__/llmProviders.test.ts
    - __tests__/llmConfigBudgetCache.test.ts
    - __tests__/recommendService.test.ts
    - __tests__/recommendInput.test.ts
    - __tests__/recommendWhy.test.ts
    - __tests__/recommendClient.test.ts
    - __tests__/
    - scripts/validateCatalogue.ts
    - scripts/
    - next.config.ts
    - tsconfig.json
    - eslint.config.mjs
    - SPEC.md
    - PLAN.md
    - tasks.csv
    - README.md
    - package-lock.json
    - .gitignore
    - .gitattributes
    - .env.example
    - LICENSE
```
