# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-16
- Commit: 301907fdcc4e13a3c087d0ac273f868434e70d33
- Run type: focused scan merged into a STALE store (built by intent footer-menu-steps); this run (intent 261216-responsive-spacing) analyzed app/, lib/site.ts, lib/pages.ts and the two site/pages tests for layout and spacing. Prior prose outside this area preserved; prior analyzed paths demoted to shallow.

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: responsive-spacing
fingerprint: 86f34035cc0071a5913d307e112bc319035e2513
analyzed:
  paths:
    - app/
    - lib/site.ts
    - lib/pages.ts
    - __tests__/site.test.ts
    - __tests__/pages.test.ts
  components:
    - RootLayout
    - LandingPage
    - SiteHeader
    - SiteFooter
    - Copyright
    - ContentPage
    - StepIcon
    - pagesContent
    - siteConfig
    - ConsentGuard
    - ConsentPage
    - GuidePage
    - UploadPage
    - ReportPage
    - GlobalStyles
shallow:
  paths:
    - public/
    - package.json
    - next.config.ts
    - lib/cameraCapture.ts
    - lib/faceCheck.ts
    - lib/qualityMessages.ts
    - lib/resizeImage.ts
    - lib/consent.ts
    - lib/catalogue.ts
    - __tests__/cameraCapture.test.ts
    - __tests__/consent.test.ts
    - __tests__/qualityMessages.test.ts
    - __tests__/resizeImage.test.ts
    - scripts/run-tests.mjs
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
