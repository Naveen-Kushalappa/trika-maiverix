# Build Instructions

## Prerequisites

- Node.js 22+
- npm

## Install dependencies

```
npm install
```

## Build

```
npm run build
```

Runs Next.js 16 Turbopack build with TypeScript check. Output in `.next/`.

## Run tests

```
npm test
```

Runs all `__tests__/**/*.test.ts` files with Node's built-in test runner (requires `--experimental-transform-types`).

Targeted regression only:

```
node --experimental-transform-types --test '__tests__/recommendations.test.ts'
```

## Lint

```
npm run lint
```

**Note:** `npm run lint` currently fails with `Error: Cannot find module '../package.json'` — this is a pre-existing broken `node_modules/.bin/eslint` link, present before this change. Run `npm install` or `npm ci` to repair.

## Troubleshooting

- If tests fail to find modules, ensure you are running from the workspace root.
- If the build fails on TypeScript, check for missing `@/` alias imports in app components.
