# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-16
- Commit: a195d089aa63f1ca0becc51cc09b833af6e5fec9

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: matching-functions
fingerprint: 054f9c3538e4e5efbb78b777270aadbf31d3f4da
analyzed:
  paths:
    - lib/ingredientMap.ts
    - lib/catalogue.ts
    - lib/consent.ts
    - data/catalogue.json
    - data/CATALOGUE_NOTES.md
    - scripts/validateCatalogue.ts
    - scripts/run-tests.mjs
    - __tests__/ingredientMap.test.ts
    - eslint.config.mjs
  components:
    - catalogue
    - ingredientMap
    - consent
    - catalogueData
shallow:
  paths:
    - lib/cameraCapture.ts
    - lib/faceCheck.ts
    - lib/qualityMessages.ts
    - lib/resizeImage.ts
    - __tests__/cameraCapture.test.ts
    - __tests__/consent.test.ts
    - __tests__/qualityMessages.test.ts
    - __tests__/resizeImage.test.ts
    - app/page.tsx
    - app/layout.tsx
    - app/upload/page.tsx
    - app/upload/guide/page.tsx
    - app/report/page.tsx
    - app/api/analyze/route.ts
    - package.json
    - next.config.ts
    - tsconfig.json
    - SPEC.md
    - PLAN.md
    - tasks.csv
    - README.md
```
