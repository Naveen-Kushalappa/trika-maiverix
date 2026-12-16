# Build Instructions — Matching functions (B3)

Sources: `code-generation-plan.md`, `unit-test-instructions.md` and `code-summary.md` under `construction/code-generation/`.

## Prerequisites

- Node 22 or newer. No environment variables, config files or services are needed: the new module is pure and reads nothing.

## Install

```bash
npm install
```

B3 added no dependency.

## Build

```bash
npm run build
```

Runs the Next.js production build, including the TypeScript strict-mode check. It exits 0 on success.

## Verify

```bash
npm test && npm run lint && npm run build
```

Expected: all tests pass, lint reports 0 errors (9 unused-variable warnings in `__tests__/cameraCapture.test.ts` belong to another task), and the build compiles. This work's own tests alone:

```bash
node scripts/run-tests.mjs __tests__/recommend.test.ts
```

## Troubleshooting

- `ERR_MODULE_NOT_FOUND` in a test: run from the project root and keep the `.ts` extension in relative imports.
- `lib/recommend.ts` imports `lib/ingredientMap.ts` (B2). On a branch without B2, the import fails: branch from `feat/B2-ingredient-map` or merge B2's PR first.
