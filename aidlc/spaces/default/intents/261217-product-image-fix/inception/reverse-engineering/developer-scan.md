# Developer Code Scan — trika-maiverix (product-image-fix)

## Developer Code Scan Results

### Scan Coverage

- **Analyzed deeply**:
  - `app/recommendations/page.tsx`
  - `app/api/recommend/route.ts`
  - `app/_components/ProductCard.tsx`
  - `app/_components/ProductImage.tsx`
  - `lib/catalogue.ts`
  - `lib/recommendService.ts`
  - `lib/recommendInput.ts`
  - `lib/recommendations.ts`
  - `data/catalogue.json` (full 63-product file)
  - `package.json`
  - `next.config.ts`
- **Skimmed only**: `tsconfig.json`, `app/globals.css`
- **Left out**: `.next/` (build output), `node_modules/` (installed deps), `.claude/`, `aidlc/`

### Packages Found

- `dailyface` — single-package Next.js 16 app — TypeScript — skincare AI recommendations

### Build System

- **Type**: npm
- **Config Files**: `package.json`, `next.config.ts`, `tsconfig.json`
- **Build Dependencies**: single package, no workspaces

### APIs Discovered

- REST (Next.js Route Handler) — `app/api/recommend/route.ts` — POST /api/recommend
- REST (Next.js Route Handler) — `app/api/analyze/route.ts` — POST /api/analyze (stub)

### Frameworks & Libraries

- Next.js — 16.5.1 — App Router, route handlers, next/image
- React — 19.3.1 — UI
- Tailwind CSS — 4.3.3 — Styling

### Test Coverage

- **Test Directories**: `__tests__/`
- **Test Frameworks**: Node.js built-in `node:test` + `node:assert/strict`
- **Coverage Config**: absent

### Code Quality Indicators

- **Linting**: ESLint 10 flat config (`eslint.config.mjs`)
- **CI/CD**: none (no `.github/`)
- **Documentation**: header comments in all lib modules; README present

### Technical Debt Signals

- `productImageSrc` in `lib/recommendations.ts` accepts only in-app paths; all 26 `image_url` entries in `data/catalogue.json` are absolute `https://` URLs — none pass the guard. See Handoff Summary.
- `next.config.ts` has no `images.remotePatterns` block — `next/image` will refuse to render any external hostname. This is a second independent blocker on top of the guard.

---

## Handoff Summary

### Intent-relevant finding — root cause of generic images

**Primary bug: `productImageSrc` in `lib/recommendations.ts` lines 96–105**

The function enforces `IN_APP_PATH = /^\/(?![/\\])[^\s?]*$/`, which accepts only paths that start with a single `/` and contain no whitespace or query string — an in-app `public/` path pattern. It explicitly excludes everything else, including absolute `https://` URLs, returning `null`:

```
export function productImageSrc(product: Pick<CatalogueProduct, 'image_url'>): string | null {
  const url = product.image_url;
  return url && IN_APP_PATH.test(url) ? url : null;  // ← rejects all https:// URLs
}
```

**The updated catalogue has 26 products with `image_url` values, all absolute `https://` URLs.** None pass `IN_APP_PATH.test(url)`, so `productImageSrc` returns `null` for every one of them. `ProductImage` sees `src === null` and renders the generic SVG drawing.

**Hosts present in the catalogue URLs (all require `images.remotePatterns`):**

| Host | Products |
|---|---|
| `scdn.speedsize.com` | Minimalist (via SpeedSize CDN) |
| `www.cetaphil.in` | Cetaphil |
| `www.ceraveindia.com` | CeraVe |
| `images.ctfassets.net` | Neutrogena (Contentful) |
| `www.laroche-posay.co.in` | La Roche-Posay |
| `theordinary.com` | The Ordinary |
| `plumgoodness.com` | Plum |
| `www.dotandkey.com` | Dot & Key |
| `www.paulaschoice.in` | Paula's Choice |
| `www.cosrx.com` | COSRX |
| `onemg.gumlet.io` | 1mg / Gumlet CDN |
| `images-static.nykaa.com` | Bioderma via Nykaa |
| `www.reequil.com` | Re'equil |

**Secondary blocker: `next.config.ts` missing `images.remotePatterns`**

Even if `productImageSrc` were fixed to allow `https://` URLs, Next.js 16 would refuse to serve them through `next/image` without matching entries in `images.remotePatterns` (`next.config.ts`). Both fixes are required.

**Files that need changing (in order of importance):**

1. `lib/recommendations.ts` — extend `productImageSrc` to also accept absolute `https://` URLs (the simplest fix is to also return the url when it matches `^https://`; the existing in-app-path guard can remain for in-app paths).
2. `next.config.ts` — add `images.remotePatterns` entries for each of the 13 distinct hosts above (or use a permissive wildcard `**` for hostname if the team prefers; a wildcard still requires the protocol).

**No change is required in the data pipeline (`data/catalogue.json`, `lib/catalogue.ts`, `lib/recommendService.ts`, `app/api/recommend/route.ts`).** The `image_url` field passes through the route unchanged — the route spreads the full `CatalogueProduct` into the response (`{ ...product, why }`), so `image_url` is already reaching `ProductCard` and `ProductImage` correctly. The break is entirely in the display layer.

### Risks / follow-up

- The 13 external hosts are brand/retailer CDNs. Their image URLs contain version hashes or query parameters and may change without notice; there is no asset caching layer. This is a known hackathon trade-off.
- Some URLs in the catalogue contain double query strings (e.g. `?rev=-1?w=500&...`), which is malformed. `next/image` may reject or mangle these. Worth auditing before demo.
- 37 of 63 catalogue products still have no `image_url`; for those the generic drawing is correct and intentional behaviour.
- `scripts/validateCatalogue.ts` currently accepts any non-empty string as `image_url`; it does not validate URL form or reachability. No change strictly needed for the fix, but noting for completeness.
