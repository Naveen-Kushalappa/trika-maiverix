# Build Instructions

## Install

```bash
npm install
```

## Environment

No environment variables or local services are needed for the consent feature. The analysis route is still a stub.

## Build

```bash
npm run build
```

## Verify the build

- The build ends with the route list, which must include `/consent`, `/upload`, `/upload/guide` and `/report`.
- `npx tsc --noEmit` prints nothing.

## Run the tests

```bash
npm test
```

`npm test` runs `scripts/run-tests.mjs`, which adds `--experimental-transform-types` only on Node versions that still accept it (newer Node strips types by default and rejects the flag). To run only the consent tests:

```bash
node scripts/run-tests.mjs __tests__/consent.test.ts
```

## Troubleshooting

- `node: bad option: --experimental-transform-types`: you are running `node --test` by hand with the old flag on a newer Node. Use `npm test` instead.
- `npm run lint` reports many problems that were there before this work. The consent files lint clean.
