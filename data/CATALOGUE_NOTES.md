# Catalogue sourcing notes (B5)

63 products (44 original + 19 added from `updated prods.json`), all real brands/lines sold in India (Cetaphil, Simple, Minimalist, The Derma Co, Plum,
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

## Update from `updated prods.json` (Dec 17)
- 7 products matched existing entries (c001, c006, c007, t006, t012, m006, m008) and had price, tier, skin types, targets and key ingredients refreshed; names and ids kept. 19 were added as new ids (c011+, t020+, m009+, s008+).
- Vocabulary mapped to SPEC §8: `oily_pores`→`enlarged_pores`, `redness_sensitive`→`redness`; skin type `sensitive` and concern `dullness_texture` have no §8 equivalent and were dropped.
- `tier` is recomputed from `price_inr` (the file's `budget_tier` disagreed with the spec in places).
- New optional columns: `image_url`, `time_of_day`, `step_order`.
- **Needs BA/PM check:** the 19 new products have `all_ingredients` equal to their key ingredients only and `fragrance_free: false` (unknown), because the update carried no full ingredient lists. Fragrance and other avoid-list matching is therefore weaker for them.
- Possible near-duplicates added as new: `prod_01` (Minimalist Salicylic + LHA cleanser) vs c003, `prod_25` (Minimalist Multi-Vitamin sunscreen) vs s002, `prod_26` (Re'equil Ultra Matte) vs s007.
