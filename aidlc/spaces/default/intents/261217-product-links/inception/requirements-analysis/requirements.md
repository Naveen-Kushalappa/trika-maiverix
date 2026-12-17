# Requirements — Product links (where to buy)

## Sources

- [desc] Initial description: link each recommended product to a Google search so users can see where to buy it right after clicking; the link is built dynamically from the product's brand and name (plus the word buy), opens in a new tab and contains no user data.
- [scope] Workflow-selected scope: express.
- SPEC.md §6 US-6 (AC5: what each product shows) and the scope table (real e-commerce links and affiliate integration are not goals); `app/_components/ProductCard.tsx` and `lib/recommendations.ts` as they are on `main` (the code knowledge base).
- Project rules: no analytics; Tailwind classes only with the brand colours; no new dependency; never implement more than the story's acceptance criteria.
- [assumption] A Google search link is not an e-commerce or affiliate integration, so it is consistent with the SPEC non-goal "real e-commerce links / affiliate integration": the user lands on search results, not on a retailer page the team chose.

## Intent Analysis

A user who likes a recommended product wants to find where to buy it. Each product card gets a "Where to buy" link that opens a Google search for the product, built from its brand and name. Nothing about the user is in the link.

Type: small UI addition with one pure helper. Complexity: simple. Depth: Minimal (express plan).

## Functional Requirements

### FR1 The link

- **FR1.1** Every product card on the recommendations page shows a "Where to buy" link.
- **FR1.2** The link goes to `https://www.google.com/search?q=` followed by the product's brand, its name and the word "buy", separated by spaces and URL-encoded. It is built by a pure function from the brand and the name only.
- **FR1.3** The link opens in a new tab and carries `rel="noopener noreferrer"`, so the search page cannot reach the app page and no referrer is sent.
- **FR1.4** The link has an accessible name that includes the product name, so a screen reader user can tell the links apart.
- **FR1.5** The link contains no user data (no skin type, concern, allergy, budget, id or analysis text), no tracking and no affiliate parameter.

## Non-Functional Requirements

- **NFR1** The helper is a pure TypeScript module with `node:test` tests covering plain names, names with `&`, `+`, `%`, `#`, quotes and non-ASCII letters, extra whitespace, and that the same product always gives the same link.
- **NFR2** The link is touch friendly (at least 44 px high) and uses Tailwind classes with the brand teal; no other colour is introduced.
- **NFR3** No new dependency, no server change, and the `/api/recommend` response is unchanged: the link is built in the browser from fields the card already has.

## Constraints

- No retailer is named or preferred, and nothing is stored or sent about the click.

## Assumptions

- The word "buy" is added to bias the results towards shops; it is a single constant and easy to remove.
- Google is the search engine for every user (`www.google.com`).

## Out of scope

- Links for the products in the morning and night routine cards, retailer or affiliate links, price checks, and a "where to buy" count or any analytics.

## Assumptions & Open Questions

None.
