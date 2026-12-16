# Build Instructions: Footer Links, Header Menu and Step Icons

## Prerequisites

- Node.js (checked here on v26.13.1) and npm. Install once with `npm install`.
- No environment variables or local services are needed for this work.

## Build

```bash
npm run build
```

Next.js 16.5.1 with Cache Components on. The five new pages read no time or request data, so they prerender as static routes.

## Build verification

1. `npm run build` exits 0 and lists `/about`, `/disclaimer`, `/faq`, `/privacy` and `/terms` as `○` (prerendered static content).
2. `npx tsc --noEmit` exits 0.
3. `npx eslint app/_components app/page.tsx app/layout.tsx app/faq app/about app/terms app/disclaimer app/privacy lib/site.ts lib/pages.ts __tests__/site.test.ts __tests__/pages.test.ts` exits 0.

## Tests

```bash
node scripts/run-tests.mjs __tests__/site.test.ts __tests__/pages.test.ts
node scripts/run-tests.mjs
```

## Troubleshooting

- `npm test` fails with `node: bad option: --experimental-transform-types` on Node v26: the `test` script in `package.json` passes that flag unconditionally. Use `node scripts/run-tests.mjs`, or point the script at it.
- `npm run build` rewrites `tsconfig.tsbuildinfo`, a file already in the project. There is no committed copy to restore.
- A whole-project `npx eslint` run reports 2 errors and 9 warnings in files this work did not touch (`app/report/page.tsx`, `app/upload/guide/page.tsx`, `__tests__/cameraCapture.test.ts`).
