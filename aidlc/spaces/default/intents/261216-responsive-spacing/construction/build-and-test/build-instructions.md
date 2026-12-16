# Build Instructions: Responsive Layout and Tighter Spacing

## Prerequisites

- Node.js (checked here on v26.13.1) and npm. Install once with `npm install`.
- No environment variables or local services are needed.

## Build

```bash
npm run build
```

Next.js 16.5.1 with Cache Components on. This work changes class names only, so every route stays prerendered (`/api/analyze` stays dynamic, as before).

## Build verification

1. `npm run build` exits 0 and lists every page as `○` (prerendered).
2. `npx tsc --noEmit` exits 0.
3. `npx eslint app/_components app/page.tsx app/layout.tsx app/consent app/upload/page.tsx lib/site.ts __tests__/layout.test.ts` exits 0.

## Tests

```bash
node scripts/run-tests.mjs __tests__/layout.test.ts
node scripts/run-tests.mjs
```

## Troubleshooting

- `npm test` fails with `node: bad option: --experimental-transform-types` on Node v26: the `test` script in `package.json` passes that flag unconditionally. Use `node scripts/run-tests.mjs`, or point the script at it.
- `npm run build` rewrites `tsconfig.tsbuildinfo`, a file already in the project. There is no committed copy to restore.
- A whole-project `npx eslint` run reports 2 errors and 9 warnings in `app/report/page.tsx`, `app/upload/guide/page.tsx` and `__tests__/cameraCapture.test.ts`. They were there before this work.
- If a spacing class seems to have no effect, check that it is written as a whole class name in the source: Tailwind only generates classes it finds as complete strings.
