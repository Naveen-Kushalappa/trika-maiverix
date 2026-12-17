# Build Instructions: About Us Content

## Setup

- Node 22 or newer, then `npm install`. No environment variables are needed for this change.

## Build and checks

```bash
npm run build
```

```bash
npm run lint
```

```bash
npx --no-install tsc --noEmit
```

## Verify

The build lists `/about` as a static page. With `npm run dev`, `/about` shows the "About Us" heading, the intro and five sections.

## Troubleshooting

- `npm test` stops with `bad option: --experimental-transform-types` on Node 26, which no longer accepts that flag. Run `node scripts/run-tests.mjs` instead; it runs the same test files.
