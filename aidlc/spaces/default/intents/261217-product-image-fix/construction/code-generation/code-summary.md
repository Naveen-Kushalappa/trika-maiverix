# Code Summary — product-image-fix

## Files created / modified

| File | Change |
|------|--------|
| `lib/recommendations.ts` | Added `EXTERNAL_URL = /^https?:\/\//` constant; extended `productImageSrc` to also accept `https?://` URLs in addition to in-app paths |
| `next.config.ts` | Added `images: { remotePatterns: [...] }` with all 13 CDN/brand hostnames from `data/catalogue.json` |
| `__tests__/recommendations.test.ts` | Removed `https://host/x.png` and `http://host/x.png` from the rejected list; added targeted regression test for external https acceptance |

## Key implementation decisions

- `productImageSrc` now accepts both in-app paths (`/products/c003.webp`) and external https/http URLs; every other value still returns null
- `next.config.ts` uses `{ protocol: 'https', hostname: '<host>' }` entries per Next.js 16 `remotePatterns` format; all 13 hosts that appear in `data/catalogue.json` are listed

## Test coverage summary

- 317/317 tests pass
- New regression test: `'productImageSrc returns an https:// URL unchanged (image-fix regression)'` — covers `https://` and `http://` external URLs
- Existing tests updated: removed `https://host/x.png` and `http://host/x.png` from the rejected-values test, as these are now valid

## Tests written but not executed in this stage

None — the full suite was run and passed.

## Pre-existing issue (not introduced by this change)

`npm run lint` fails with `Error: Cannot find module '../package.json'` in the ESLint binary. Confirmed against the unmodified tree before any change — this is a broken `node_modules/.bin/eslint` link that requires `npm install` or `npm ci` to repair.

## Deviations from plan

None.
