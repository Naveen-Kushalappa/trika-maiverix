// "Where to buy" link for a product card. A plain Google search built from the
// brand and name only; no retailer or affiliate integration (SPEC non-goal).
// Pure TypeScript: no React, Next.js or server imports, so it is safe in the browser.

// Word added to the search to bias the results towards shops.
export const SEARCH_SUFFIX = 'buy';

const SEARCH_URL = 'https://www.google.com/search';

export function whereToBuyUrl(product: { brand: string; name: string }): string {
  const query = `${product.brand} ${product.name} ${SEARCH_SUFFIX}`.replace(/\s+/g, ' ').trim();
  const params = new URLSearchParams({ q: query });
  return `${SEARCH_URL}?${params.toString()}`;
}
