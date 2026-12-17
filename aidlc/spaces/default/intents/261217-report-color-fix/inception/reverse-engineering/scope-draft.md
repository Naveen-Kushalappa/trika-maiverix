# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-17
- Commit: 40f8ed7b3040a61a9b0f7d249d2cf2bdcc2a1181

## Scope of Analysis

```yaml
scope_version: 1
kind: full
intent: report-color-fix
fingerprint: e879408225e45454be8986dfe3602fd35b830573
analyzed:
  paths:
    - ./
  components:
    - app/page.tsx (Home)
    - app/consent/page.tsx
    - app/upload/page.tsx
    - app/upload/guide/page.tsx
    - app/report/page.tsx
    - app/about/page.tsx, faq/page.tsx, privacy/page.tsx, terms/page.tsx, disclaimer/page.tsx
    - app/layout.tsx
    - app/api/analyze/route.ts
    - app/_components/ConsentGuard.tsx
    - app/_components/ContentPage.tsx
    - app/_components/Copyright.tsx
    - app/_components/FaceScanIllustration.tsx
    - app/_components/HowItWorks.tsx
    - app/_components/Loader.tsx
    - app/_components/SiteFooter.tsx
    - app/_components/SiteHeader.tsx
    - app/_components/StepIcon.tsx
    - lib/catalogue.ts
    - lib/recommend.ts
    - lib/ingredientMap.ts
    - lib/consent.ts
    - lib/explanationGuard.ts
    - lib/faceCheck.ts
    - lib/pages.ts
    - lib/qualityMessages.ts
    - lib/resizeImage.ts
    - lib/cameraCapture.ts
    - lib/site.ts
    - scripts/validateCatalogue.ts
    - scripts/run-tests.mjs
shallow:
  paths:
    - data/catalogue.json
```
