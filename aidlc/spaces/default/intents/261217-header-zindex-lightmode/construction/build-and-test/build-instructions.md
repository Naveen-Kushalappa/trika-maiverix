# Build Instructions

- `node --experimental-transform-types --test '__tests__/**/*.test.ts'`
- `node node_modules/eslint/bin/eslint.js app/_components/SiteHeader.tsx app/globals.css __tests__/headerZindexLightMode.test.ts`
- `node node_modules/next/dist/bin/next build`
