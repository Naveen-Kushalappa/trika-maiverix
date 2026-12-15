# Build Instructions — camera-capture-option

## Prerequisites

- Node.js 22.x (project uses `--experimental-transform-types` for direct TypeScript execution)
- Dependencies already installed in `node_modules/`

## Dependency Installation

```
npm ci
```

## Type Check (Build)

```
node node_modules/typescript/bin/tsc --noEmit
```

Expected: zero output, exit code 0.

Note: The `npx tsc` / `.bin/tsc` shim is broken in this environment (points to a missing `../lib/tsc.js`). Use the direct module path above.

## Lint (App Source Only)

```
node node_modules/eslint/bin/eslint.js app/ lib/ __tests__/
```

Expected: exit code 0, no errors in `app/upload/page.tsx` or `lib/cameraCapture.ts`.

Pre-existing lint warnings in `app/report/page.tsx` and `app/upload/guide/page.tsx` are outside this change's scope.

## Unit Tests

```
node --experimental-transform-types --test '__tests__/**/*.test.ts'
```

Expected: 18 pass, 0 fail.

## Full Build (optional — requires network access for WASM assets)

```
node node_modules/next/dist/bin/next build
```

The Next.js build is optional for local verification; it bundles and type-checks the full app. It downloads MediaPipe WASM assets at runtime from an external CDN; the build itself does not require network access.

## Troubleshooting

- **`ERR_MODULE_NOT_FOUND` for `.bin/tsc`**: Node.js binary wrapper is broken; use `node node_modules/typescript/bin/tsc` instead.
- **`MODULE_TYPELESS_PACKAGE_JSON` warning in tests**: add `"type": "module"` to `package.json` to suppress (not required for correctness).
- **Camera API in tests**: `getUserMedia` and `OffscreenCanvas` are mocked via `Object.defineProperty(globalThis, ...)` in the test file; they are not available in Node.js natively.
