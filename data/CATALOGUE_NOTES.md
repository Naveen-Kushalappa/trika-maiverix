# Catalogue sourcing notes (B5)

44 products, all real brands/lines sold in India (Cetaphil, Simple, Minimalist, The Derma Co, Plum,
CeraVe, La Roche-Posay, Neutrogena, Dot & Key, Olay, Aqualogica, Re'equil). Covers all 4 steps
(cleanser/treatment/moisturiser/sunscreen), all 3 budget tiers, and every concern type in SPEC.md §8.

No prescription-strength actives (e.g. adapalene) are included, per SPEC.md §9 footnote.

**Prices and ingredient lists are approximate**, compiled from general product knowledge and spot
web searches at build time (retail prices shift often and vary by retailer/promotion). `all_ingredients`
lists are illustrative, not full INCI labels — enough for the avoid-ingredient matching logic
(SPEC.md §10), not a substitute for the real label.

**Before this ships beyond the hackathon demo**, the BA/PM owner named in SPEC.md §9 should verify:
- current prices and tier classification against the brand's own site or a retailer
- full, accurate ingredient lists (INCI) for each product
- the concern → ingredient map itself (SPEC.md §9 footnote: "this is a starting point, not a
  reviewed reference")
