// Explanation guard — verifies an LLM-written "why this suits you" explanation
// (SPEC.md §10 step 6) mentions only ingredients actually in *that* product's
// catalogue entry. Catches the LLM crediting a product with an ingredient that
// belongs to a different catalogue product (or isn't in the catalogue at all).
// This is what SPEC.md §13 T5 checks: "Mention only products and ingredients
// that are actually in the catalogue entry."
//
// Pure, deterministic, no AI call of its own — it only checks text already
// generated elsewhere (B4's /api/recommend).
import type { Catalogue, CatalogueProduct } from './catalogue.ts';

export interface GuardResult {
  ok: boolean;
  /** Ingredient terms the explanation mentions that this product's entry does not list. */
  unverifiedMentions: string[];
}

function normalizeIngredient(raw: string): string {
  return raw.replace(/_/g, ' ').trim().toLowerCase();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Every ingredient term known anywhere in the catalogue, normalized and deduped. */
function catalogueVocabulary(catalogue: Catalogue): string[] {
  const seen = new Set<string>();
  for (const product of catalogue) {
    for (const ingredient of product.all_ingredients) {
      seen.add(normalizeIngredient(ingredient));
    }
  }
  // Longest first, so a multi-word term matches before a shorter term it contains.
  return [...seen].sort((a, b) => b.length - a.length);
}

/**
 * Checks `explanation` against `product`'s own ingredient list. `catalogue` supplies
 * the universe of ingredient terms worth looking for — an explanation that names an
 * ingredient from some *other* product's entry is exactly the hallucination this
 * guards against.
 */
export function guardExplanation(
  product: CatalogueProduct,
  explanation: string,
  catalogue: Catalogue
): GuardResult {
  const ownIngredients = new Set(product.all_ingredients.map(normalizeIngredient));
  const unverifiedMentions: string[] = [];

  for (const term of catalogueVocabulary(catalogue)) {
    if (ownIngredients.has(term)) continue; // mentioning the product's own ingredient is fine
    const pattern = new RegExp(`\\b${escapeRegExp(term)}\\b`, 'i');
    if (pattern.test(explanation)) {
      unverifiedMentions.push(term);
    }
  }

  return { ok: unverifiedMentions.length === 0, unverifiedMentions };
}
