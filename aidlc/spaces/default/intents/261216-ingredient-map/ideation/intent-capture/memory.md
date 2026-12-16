<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-12-16T05:08:27Z — Q5 "Not identified" contradicted Q6/Q7, which name four people; asked Q10 and recorded those four as the stakeholders.
- 2026-12-16T05:08:27Z — Q8 "nothing excluded" was ambiguous; Q11 settled it as display-name mapping plus some model of strength.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-12-16T05:08:27Z — How strength is modelled is open: the product data has no concentration field, only percentages inside product names. Settle it in requirements/design.
- 2026-12-16T05:08:27Z — ingredient_guide.json's concern keys (dry_skin, oily_skin, sensitive_skin…) differ from SPEC §8's; a mapping is needed in design.
