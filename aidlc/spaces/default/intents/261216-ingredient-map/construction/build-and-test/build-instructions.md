# Build Instructions — Concern-to-ingredient map (B2)

Sources: each Unit's `code-generation-plan.md`, `unit-test-instructions.md` and `code-summary.md` under `construction/u1-ingredient-vocabulary/code-generation/` and `construction/u2-concern-map/code-generation/`.

## Prerequisites

- Node 22 or newer (the test runner needs it). No other tool is needed.
- No environment variables, config files or local services are needed for this work: the new module is pure and reads nothing.

## Install

```bash
npm install
```

No dependency was added by B2.

## Build

```bash
npm run build
```

This runs the Next.js production build (TypeScript strict-mode check included). It prints the route list and exits 0 on success.

## Verify

```bash
npm test && npm run lint && npm run build
```

This is the intent's recorded verification command. Expected: all tests pass, lint reports 0 errors (9 unused-variable warnings in `__tests__/cameraCapture.test.ts` are known and belong to another task), and the build compiles.

## Troubleshooting

- `ERR_MODULE_NOT_FOUND` for `lib/ingredientMap.ts` in a test: run from the project root, and keep the `.ts` extension in imports.
- A test file fails to start on an older Node: the runner adds `--experimental-transform-types` only when the Node version knows it; upgrade to Node 22 or newer.
- Lint errors in `.claude/` or `aidlc/`: those folders are ignored in `eslint.config.mjs`; if they show up, the config change was lost.
