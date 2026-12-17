# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-17
- Commit: 16c84e57b565aa5f7c3553e1be417a1ed5340355
- Run type: focused scan merged into a STALE store (last built by intent real-analyze-endpoint at commit a80ea8f). This run (intent product-image-fix) deeply analyzed the recommendations page, the recommend API route, the ProductCard and ProductImage components, lib/catalogue.ts, lib/recommendService.ts, lib/recommendInput.ts, lib/recommendations.ts, and data/catalogue.json (full 63-product file). Prior prose outside this area preserved. Prior analyzed paths demoted to shallow.
- Key finding: `productImageSrc` in `lib/recommendations.ts` enforces `IN_APP_PATH = /^\/(?![/\\])[^\s?]*$/`, which rejects all absolute `https://` URLs. The updated catalogue has 26 products with `https://` image URLs. `next.config.ts` also lacks `images.remotePatterns`. Both must be fixed to show product photos.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: product-image-fix
fingerprint: b87483207b6e16153a045025a0e47d01c4062806
analyzed:
  paths:
    - app/recommendations/
    - app/api/recommend/
    - lib/catalogue.ts
    - lib/recommendService.ts
    - lib/recommendInput.ts
    - lib/recommendations.ts
    - data/catalogue.json
  components:
    - RecommendationsPage
    - RecommendAPIRoute
    - recommendService
    - recommendInput
    - catalogue
    - catalogueData
    - recommendationsView
shallow:
  paths:
    - app/api/
    - app/upload/page.tsx
    - app/report/page.tsx
    - lib/llm/
    - lib/qualityMessages.ts
    - lib/resizeImage.ts
    - lib/readLimited.ts
    - lib/faceCheck.ts
    - package.json
    - __tests__/recommendSecurity.test.ts
    - __tests__/qualityMessages.test.ts
    - lib/recommend.ts
    - lib/recommendations.ts
    - lib/recommendWhy.ts
    - lib/recommendClient.ts
    - lib/ingredientMap.ts
    - lib/explanationGuard.ts
    - lib/consent.ts
    - lib/site.ts
    - lib/pages.ts
    - lib/cameraCapture.ts
    - lib/
    - app/_components/BudgetSelector.tsx
    - app/_components/
    - app/globals.css
    - app/layout.tsx
    - app/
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
