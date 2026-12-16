# Build Instructions: DailyFace Homepage

## Prerequisites

- Node.js (checked here with v26.13.1) and npm.
- Dependencies installed: `npm install` (no new dependency was added by this work).

## Environment

No environment variables or local services are needed for the header, footer and homepage.

## Build

```
npm run build
```

Next.js 16.5.1 with Cache Components compiles, type-checks and prerenders the routes. The footer's current-year copyright is read in a cached server component (`app/_components/Copyright.tsx`), which is what lets `/` prerender.

## Verify the build

- The command exits with code 0.
- The route table lists `/`, `/consent`, `/report`, `/upload` and `/upload/guide` as static (`○`) and `/api/analyze` as dynamic (`ƒ`). Static routes show a 1 day revalidate and 1 week expire, which comes from the cached footer year.

## Other checks

```
npx tsc --noEmit
npx eslint app/layout.tsx app/page.tsx app/_components lib/site.ts __tests__/site.test.ts
node scripts/run-tests.mjs
```

## Troubleshooting

- `npm test` stops with `node: bad option: --experimental-transform-types` on Node 26 and newer. The `test` script in `package.json` passes that flag directly. Run `node scripts/run-tests.mjs` instead; it adds the flag only on Node versions that accept it.
- A build error naming `Date.now()` or `new Date()` while prerendering means a server component reads the current time outside a cache. Read it inside a `'use cache'` component, as `Copyright.tsx` does.
- `npm run build` rewrites `tsconfig.tsbuildinfo`, which is a file already in the project.
