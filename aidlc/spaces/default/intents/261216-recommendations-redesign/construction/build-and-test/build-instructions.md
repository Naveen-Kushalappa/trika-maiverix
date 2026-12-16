# Build Instructions: Recommendations Page Redesign

## Prerequisites

- Node 22 or newer (checked on v26.13.1) and `npm install`. This work adds no dependency.
- No environment variable is needed for `/recommendations`; it runs on mock data.

## Commands (from the project root)

| Purpose | Command |
|---|---|
| Unit tests | `node scripts/run-tests.mjs` |
| Lint | `npm run lint` |
| Type check | `npx tsc --noEmit` |
| Production build | `npm run build` |
| Run locally | `npm run dev` |

## Verify the build

- The build's route list includes `/recommendations` as a static page.
- The page needs a skin analysis in the browser's session. Without one it shows "No analysis found. Start over".

## Troubleshooting

- `npm test` fails on Node 26 with `bad option: --experimental-transform-types`. Use `node scripts/run-tests.mjs`.
- A product photo does not show: check that the file is under `public/`, and that `image_url` starts with one `/` and has no spaces or `?`.
