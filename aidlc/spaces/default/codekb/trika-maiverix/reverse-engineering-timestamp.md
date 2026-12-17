# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-17
- Commit: b1238a8b0934b8360181103c429568e94a20fc29
- Run type: focused scan merged into a STALE store (last built by intent real-analyze-endpoint at a80ea8f). This run (intent 261217-about-us-content) deeply analyzed the About Us and Privacy pages, the shared `ContentPage`, `lib/pages.ts`, `lib/site.ts`, `lib/consent.ts` and the two tests that pin them. Prior prose outside this area is preserved, and the store's earlier deep coverage was demoted to shallow.
- Previous run: 16c84e57b565aa5f7c3553e1be417a1ed5340355 (intent product-image-fix) deeply analyzed the recommendations page, the recommend API route, the product card and image components, the catalogue and the recommend service. Its findings are kept in the other files; its paths are listed as shallow here, because the scope below describes one run. The two runs were joined when main was merged into fix/aboutus.
- Known stale prose: the analyze, upload, report and provider-layer sections describe commit a80ea8f, before PR #13 (PLAN A3-A5) replaced the `/api/analyze` stub and PR #14 moved the report page to brand tokens. Rescan that area before relying on it.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: about-us-content
fingerprint: 100ca9102f59ade26c232710a8cbe3b7028f6ff2
analyzed:
  paths:
    - app/about/
    - app/_components/ContentPage.tsx
    - app/privacy/
    - lib/pages.ts
    - lib/site.ts
    - lib/consent.ts
    - __tests__/pages.test.ts
    - __tests__/site.test.ts
  components:
    - AboutPage
    - PrivacyPage
    - ContentPage
    - pagesContent
    - siteConfig
    - consent
shallow:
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
    - lib/recommend.ts
    - lib/recommendations.ts
    - lib/recommendWhy.ts
    - lib/recommendClient.ts
    - lib/catalogue.ts
    - lib/ingredientMap.ts
    - lib/explanationGuard.ts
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
