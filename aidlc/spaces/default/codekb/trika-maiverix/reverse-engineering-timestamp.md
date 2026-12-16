# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-15
- Commit: dde73a9d85cfb29b60c29d061b80bfd47f549696

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: photo-consent-page
fingerprint: 40814c628c6c3fd923f12e701c1ff75e8a64ac5c
analyzed:
  paths:
    - app/page.tsx
    - app/layout.tsx
    - app/upload/page.tsx
    - app/upload/guide/page.tsx
    - app/report/page.tsx
    - app/api/analyze/route.ts
    - lib/cameraCapture.ts
    - lib/faceCheck.ts
    - lib/qualityMessages.ts
    - lib/resizeImage.ts
    - __tests__/cameraCapture.test.ts
    - package.json
    - next.config.ts
    - tsconfig.json
    - eslint.config.mjs
    - SPEC.md
    - PLAN.md
    - tasks.csv
    - README.md
  components:
    - UploadPage
    - GuidePage
    - ReportPage
    - AnalyzeAPIRoute
    - RootLayout
    - LandingPage (Boilerplate)
    - cameraCapture
    - faceCheck
    - resizeImage
    - qualityMessages
shallow:
  paths:
    - ./
    - __tests__/qualityMessages.test.ts
    - __tests__/resizeImage.test.ts
    - app/globals.css
    - public/
    - package-lock.json
    - .gitignore
    - .gitattributes
    - LICENSE
```
