# Code Summary — Product links (where to buy)

## Files

- Created `lib/productLinks.ts`: `whereToBuyUrl({ brand, name })` returns `https://www.google.com/search?q=<brand> <name> buy`, built with `URLSearchParams`, whitespace collapsed and trimmed. It reads only brand and name, has no React, Next or server imports, and keeps the search word in a `SEARCH_SUFFIX` constant.
- Created `__tests__/productLinks.test.ts`: 6 tests (exact URL; `&`, `+`, `%`, `#`, quotes and non-ASCII read back unchanged; whitespace; one `q` parameter on the Google prefix; same URL every time; a real catalogue product adds no other field).
- Modified `app/_components/ProductCard.tsx`: a "Where to buy" link below the "Why this suits you" block, `target="_blank"`, `rel="noopener noreferrer"`, an `aria-label` naming the product and saying it opens a new tab, `min-h-11`, brand teal, an `aria-hidden` external-link icon, and `data-testid="product-link-<id>"`. A plain anchor, not `next/link`, because the link is external.
- Modified `SPEC.md`: one §15 row. §8 untouched.

## Decisions

- A plain Google search, not a retailer or affiliate link (a SPEC non-goal); the word "buy" biases results towards shops and is one constant.
- The link sits under the "Why this suits you" text because the header block holding the name and price is already tight on a phone.
- No server change: the `/api/recommend` response is unchanged and the link is built in the browser.

## Tests

Test order followed the team's cadence for modules that are not the B2, B3 and B6 rules code: the helper first, then its tests, run until green. `npm test` 356 of 356 pass; `npm run lint` 0 errors (12 warnings that already existed); `npm run build` and `npx tsc --noEmit` clean; no provider key name or host in `.next/static`.

By hand in the in-app browser (a saved oily analysis): four cards, four links; each `href` is the Google search for brand, name and "buy" (for example `Minimalist+2%25+Salicylic+Acid+Serum+buy`, and `Re%27equil+...+SPF50+PA%2B%2B%2B+buy` for a name with an apostrophe and pluses), each is 44 px high with `target="_blank"` and `rel="noopener noreferrer"`, and the icon is hidden from screen readers. The card looks right in a screenshot. The link was not clicked, to avoid leaving the app.

## Tests written but not executed in this stage

None.

## Deviations from the plan

- The developer read the link notes under `node_modules/next/dist/docs/app/` because there is no `01-app/` folder in this Next.js version; the content was the same.
