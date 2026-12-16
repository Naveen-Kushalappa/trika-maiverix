# Requirements Analysis Questions — Matching functions (B3)

Context: SPEC.md §10 steps 3 to 5 define how products are chosen: keep products whose `skin_types` include the user's skin type, with no avoided ingredient and the right budget tier; score them (3 per matching concern weighted by severity 1/2/3, plus 1 per key ingredient on the look-for list); pick the top product per step, with sunscreen always and treatment 1 to 2. Four points are not settled by the spec.

## Q1. [Product] When two products score the same, which one wins?

Why it matters: the catalogue has 44 products and many will tie, and the same input must always give the same recommendation (so the tests can be exact).

- A. The cheaper one; if still tied, the one with the smaller product ID
- B. The one with the smaller product ID only
- C. The pricier one; if still tied, the smaller product ID
- X. Other (please specify)

[Answer]: A

## Q2. [Product] When does the second treatment get picked (SPEC says treatment 1 to 2)?

Why it matters: a treatment is the active product (for example a serum). Two treatments can overlap or irritate, so the rule must say when a second is worth showing.

- A. Only when the user has two or more different concerns and the second-best treatment scores above zero for a concern the top one does not target
- B. Whenever the user has two or more concerns, take the top two treatments
- C. Always one treatment only for now
- X. Other (please specify)

[Answer]: A

## Q3. [Product] What happens when a step has no candidate (for example no premium sunscreen)?

Why it matters: the premium tier has just one product per step, and avoided ingredients can remove the rest. SPEC says sunscreen is "always" shown.

- A. Drop the budget tier for that step only and pick the best sunscreen (or other step) from any tier; skip only if nothing at all remains
- B. Leave the step empty and say so in the result (the caller decides what to show)
- C. Drop the budget tier for sunscreen only; other steps stay empty when nothing fits
- X. Other (please specify)

[Answer]: A

## Q4. [Developer] What should the result carry besides the chosen products?

Why it matters: B4 (`/api/recommend`) will use this result and needs to know when a product was chosen outside the requested budget tier.

- A. The chosen products per step, plus a flag on each product saying whether it is outside the requested budget tier
- B. Just the chosen products in step order; the caller works out the rest
- X. Other (please specify)

[Answer]: A
