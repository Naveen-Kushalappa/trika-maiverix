# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-17
- Commit: c1e709ad9fc4c422dd7f967f53f795bb4f215206
- Run type: focused scan merged into a STALE store (last built by intent about-us-content at b1238a8). This run (intent 261217-camera-switch-fix) deeply analyzed `app/upload/page.tsx`, `lib/cameraCapture.ts`, `app/_components/FaceScanIllustration.tsx`, and `app/upload/guide/page.tsx`. Root cause found: `lib/cameraCapture.ts` line 21 — `facingMode: 'environment'` locks `getUserMedia` to the rear camera; no camera-flip UI exists. Prior prose for areas outside these paths is preserved; the store's earlier deep coverage is demoted to shallow.
- Previous run: b1238a8b0934b8360181103c429568e94a20fc29 (intent about-us-content) deeply analyzed About Us, Privacy, ContentPage, lib/pages.ts, lib/site.ts, lib/consent.ts and their tests. Its paths are listed as shallow here.
- Known stale prose: the analyze, upload (prior description), report and provider-layer sections describe commit a80ea8f/b1238a8, before PR #13 (PLAN A3-A5). The upload page has been substantially updated since that scan. This run re-read it completely.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: camera-switch-fix
fingerprint: 2a6a1c25883b43eb47e92c1675c32cf874a3a7d2
analyzed:
  paths:
    - app/upload/
    - app/_components/FaceScanIllustration.tsx
  components:
    - UploadPage
    - UploadContent
    - GuidePage
    - FaceScanIllustration
    - openCamera
    - isCameraSupported
    - captureFrame
    - stopStream
shallow:
  paths:
    - app/about/
    - app/_components/ContentPage.tsx
    - app/privacy/
    - lib/pages.ts
    - lib/site.ts
    - lib/consent.ts
    - __tests__/pages.test.ts
    - __tests__/site.test.ts
    - app/api/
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
