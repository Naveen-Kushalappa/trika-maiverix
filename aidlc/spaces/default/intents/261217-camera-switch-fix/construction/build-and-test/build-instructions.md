# Build Instructions

## Prerequisites

- Node.js 22+, npm

## Install dependencies

```
npm install
```

## Build

```
npm run build
```

## Run targeted tests (camera switch)

```
node --experimental-transform-types --test '__tests__/cameraCapture.test.ts'
```

## Run full suite

```
npm test
```

## Lint

```
npm run lint
```

## Inputs

Built from: `code-generation-plan.md`, `unit-test-instructions.md`, `code-summary.md` — all under `construction/code-generation/`.
