# Requirements — AM/PM routine (US-7, stretch)

## Sources

- [desc] Initial description: the request for the AM/PM routine on the recommendations page, built from the recommended products only, with rules in a pure `lib/routine.ts` (no AI) and tests in `__tests__/routine.test.ts`.
- [scope] Workflow-selected scope: express.
- SPEC.md §6 US-7 (AC1: morning and night steps, using only the recommended products; AC2: built only if US-1 to US-6 pass), §10 (matching rules), §11.
- The recommendations page and the recommend response as they are on `main` (the code knowledge base).
- The project rules: deterministic code decides, the model only writes explanations; keep the medical disclaimer visible; no new dependency.
- [assumption] The owner explicitly chose to start this stretch item now, overriding the project rule "never start stretch work (US-7) before US-1 to US-6 pass".

## Intent Analysis

After the user sees their recommended products, show when to use each one: a morning list and a night list. The two lists use only the products already shown. Which product goes in the morning or at night is a safety question (for example a retinoid at night, sunscreen in the morning), so it is decided by fixed rules in code and covered by tests, not by the AI.

Type: new feature on an existing page. Complexity: simple. Depth: Minimal (express plan).

## Functional Requirements

### FR1 Building the routine

- **FR1.1** A pure function takes the recommended products and returns a morning list, a night list and a list of notes. It uses only the products it is given; it never adds a product. (US-7 AC1)
- **FR1.2** Cleanser and moisturiser appear in both lists. Sunscreen appears in the morning list only.
- **FR1.3** A treatment containing a retinoid (retinol, retinal, adapalene), an exfoliating acid (glycolic, lactic, mandelic) or benzoyl peroxide, or hydroquinone, appears in the night list only.
- **FR1.4** A treatment containing vitamin C appears in the morning list only. Any other treatment appears in both lists.
- **FR1.5** Each list is in routine order: cleanser, treatment, moisturiser, sunscreen. Each step carries a short instruction for how to use it.

### FR2 Notes

- **FR2.1** When a night treatment contains a retinoid, a note says to wear sunscreen every morning.
- **FR2.2** When the night treatments include both a retinoid and an exfoliating acid, a note says to use them on different nights.
- **FR2.3** When no sunscreen is among the products, a note says to add one before using the routine in the day.
- **FR2.4** A last note always says to introduce one product at a time and that this is cosmetic guidance, not medical advice.

### FR3 The page

- **FR3.1** The recommendations page shows the routine below the product steps, as a morning card and a night card, once the products have loaded and there is at least one product. It is not shown while loading, on an error, or with no products.
- **FR3.2** The page uses the same products as the list above it, so changing the budget tier changes the routine too.

## Non-Functional Requirements

- **NFR1** The routine is built in the browser from data already on the page. It makes no network request and calls no AI.
- **NFR2** The module is pure TypeScript with no React or Next imports and no I/O, so it runs under `node:test`.
- **NFR3** The page follows the project style: Tailwind classes only, brand teal and amber, and the medical disclaimer stays visible.

## Constraints

- No new dependency. SPEC §8 and §11 are not changed.
- The routine does not change which products are chosen.

## Assumptions

- The ingredient names of a product are matched through `toIngredientId`, so catalogue spellings such as `ceramide_np` and `vitamin_c` resolve the same way as in the matching rules.

## Out of scope

- AI wording for the routine, saving or sharing the routine, reminders, and products for days of the week.

## Assumptions & Open Questions

None.
