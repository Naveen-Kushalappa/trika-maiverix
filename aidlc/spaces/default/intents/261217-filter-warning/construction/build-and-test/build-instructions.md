# Build Instructions

## Prerequisites

- Node 22 or newer (checked on Node 26)
- `npm install`
- `.env.local` with the AI provider keys, as in `.env.example`. Only real analyses need them; the tests do not

This work adds no dependency, environment variable or configuration.

## Build and check

Run from the workspace root:

```bash
node scripts/run-tests.mjs
npm run lint
npm run build
```

Each command must exit with 0.

## Troubleshooting

- `npm test` fails on Node 26 because Node no longer accepts `--experimental-transform-types`. Use `node scripts/run-tests.mjs`, which runs the same tests.
- `npx tsc --noEmit` needs a build first, because Next.js generates some of the types.
