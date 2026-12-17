# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-17
- Commit: 4bf67511bc93bdfc6990d33d2926ef1d89b40b4b
- Run type: focused scan merged into a STALE store (last built by intent about-us-content at b1238a8). This run (intent 261217-filter-warning) deeply analyzed the photo analysis path: the analyze route and its modules, the contract validator, the provider layer, the upload and report pages, and the tests that pin them. Prior prose outside this area is preserved, with outdated statements about the product images, About Us, AM/PM routine and allergies corrected from a light read. The store's earlier deep coverage was demoted to shallow.
- Previous runs: b1238a8 (about-us-content), 16c84e5 (product-image-fix), a80ea8f (real-analyze-endpoint).
- Less certain prose: the homepage, layout, catalogue data and recommend service sections come from earlier scans and were not fully re-read.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: filter-warning
fingerprint: ceee2300490643aee329a16b2e43ebeeaecf4c1b
analyzed:
  paths:
    - app/api/analyze/
    - app/upload/
    - app/report/
    - lib/analyzeOutcome.ts
    - lib/analyzePrompt.ts
    - lib/analyzeService.ts
    - lib/analyzeSummary.ts
    - lib/analyzeUpload.ts
    - lib/contract.ts
    - lib/qualityMessages.ts
    - lib/reportRows.ts
    - lib/faceCheck.ts
    - lib/userEdits.ts
    - lib/recommendInput.ts
    - lib/llm/
    - __tests__/analyzeFakes.ts
    - __tests__/analyzeOutcome.test.ts
    - __tests__/analyzePrompt.test.ts
    - __tests__/analyzeService.test.ts
    - __tests__/analyzeSummary.test.ts
    - __tests__/contract.test.ts
    - __tests__/qualityMessages.test.ts
    - __tests__/reportRows.test.ts
  components:
    - AnalyzeAPIRoute
    - analyzeService
    - analyzeUpload
    - analyzePrompt
    - analyzeSummary
    - contract
    - analyzeOutcome
    - UploadPage
    - GuidePage
    - ReportPage
    - reportRows
    - userEdits
    - recommendInput
    - llmProviderLayer
    - faceCheck
    - qualityMessages
shallow:
  paths:
    - app/about/
    - app/privacy/
    - app/_components/ContentPage.tsx
    - lib/pages.ts
    - lib/site.ts
    - lib/consent.ts
    - __tests__/pages.test.ts
    - __tests__/site.test.ts
    - app/api/
    - app/recommendations/
    - app/_components/BudgetSelector.tsx
    - app/_components/ProductCard.tsx
    - app/_components/ProductImage.tsx
    - app/_components/
    - app/globals.css
    - app/layout.tsx
    - app/
    - lib/resizeImage.ts
    - lib/readLimited.ts
    - lib/recommendService.ts
    - lib/recommend.ts
    - lib/recommendations.ts
    - lib/recommendWhy.ts
    - lib/recommendClient.ts
    - lib/routine.ts
    - lib/catalogue.ts
    - lib/ingredientMap.ts
    - lib/explanationGuard.ts
    - lib/cameraCapture.ts
    - lib/
    - data/
    - public/
    - __tests__/recommendSecurity.test.ts
    - __tests__/recommend.test.ts
    - __tests__/explanationGuard.test.ts
    - __tests__/recommendationsPage.test.ts
    - __tests__/recommendations.test.ts
    - __tests__/layout.test.ts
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
    - package.json
    - package-lock.json
    - SPEC.md
    - PLAN.md
    - tasks.csv
    - README.md
    - .gitignore
    - .gitattributes
    - .env.example
    - LICENSE
```
