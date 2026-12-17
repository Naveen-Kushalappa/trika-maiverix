# Build instructions — Product links

## Prerequisites

- Node 22 or newer and `npm install` (no new dependency was added).
- No environment variable is needed: the link is built in the browser from the product's brand and name.

## Build commands

Run from the workspace root:

```bash
npm test
npm run lint
npm run build
npx tsc --noEmit
```

## Build verification

- `npm test` exits 0 with every test passing, including `__tests__/productLinks.test.ts` (6 tests).
- `npm run lint` exits 0 with no errors (12 warnings existed before this work).
- `npm run build` exits 0.
- `npx tsc --noEmit` prints nothing.
- `grep -rl "GEMINI_API_KEY\|GROQ_API_KEY\|generativelanguage\|api.groq.com" .next/static` finds nothing.

## Manual check

Save an analysis in the browser (`sessionStorage` key `df_analysis`) and open `/recommendations`: every product card shows a "Where to buy" link whose address is `https://www.google.com/search?q=` plus the brand, name and `buy`; it opens in a new tab.

## Troubleshooting

- No link on a card: the card did not rebuild; restart the dev server.
- A product name with special characters opens a wrong search: check `whereToBuyUrl` in `lib/productLinks.ts`; it encodes through `URLSearchParams`.
