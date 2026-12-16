// Mock of the recommendation response (SPEC.md §11) until the real
// `POST /api/recommend` route exists. Replacing `getRecommendations` with a
// fetch to that route is the only change the page needs.
// Plain module: no React or Next imports, so node:test can load it.

import catalogueData from '../data/catalogue.json' with { type: 'json' };
import type { Catalogue } from './catalogue.ts';
import type { BudgetChoice, RecommendedProduct } from './recommendations.ts';

/** The skin analysis the page passes in (SPEC.md §8). The mock does not read it. */
export interface RecommendAnalysis {
  skin_type: string;
  concerns: { type: string; severity: string; zones: string[] }[];
  sensitivity_flags: string[];
  referral_flag: boolean;
  confidence: string;
  summary: string | null;
}

export interface RecommendResponse {
  products: RecommendedProduct[];
}

const CATALOGUE = catalogueData as Catalogue;

// Fixed picks per choice. Premium has no treatment and carries the Mid
// sunscreen (s004), the nearest tier, so the empty-step and out-of-tier
// behaviour show on the running page.
const PICKS: Record<BudgetChoice, readonly string[]> = {
  all: ['c003', 't004', 't001', 'm002', 's001'],
  budget: ['c003', 't004', 'm001', 's001'],
  mid: ['c006', 't001', 'm002', 's004'],
  premium: ['c008', 'm008', 's004'],
};

// One sentence per product. Each names only ingredients in that product's key_ingredients.
const WHY: Record<string, string> = {
  c003: 'Salicylic acid helps clear pores and keep oil in check, which suits skin that gets shiny.',
  t004: 'Salicylic acid in a leave-on serum helps with blocked pores and breakouts.',
  t001: 'Niacinamide and zinc PCA help balance oil and calm the look of redness.',
  m001: 'Glycerin draws water into the skin for light, everyday moisture.',
  m002: 'Ceramide NP and hyaluronic acid help hold water in the skin and support its barrier.',
  s001: 'Avobenzone gives broad UV cover in a dry-touch finish, so it is easy to wear every day.',
  c006: 'Ceramide NP and niacinamide cleanse without leaving skin tight.',
  s004: 'Vitamin C and vitamin E add antioxidant care to your daily sun protection.',
  c008: 'Ceramide 3 and niacinamide give a gentle, hydrating cleanse for skin that feels dry.',
  m008: 'Centella asiatica and panthenol soothe and comfort skin that feels sensitive.',
};

/**
 * Products for an analysis and a budget choice (default "all").
 * Each product is the catalogue entry unchanged, plus a `why` sentence.
 */
export async function getRecommendations(
  analysis: RecommendAnalysis,
  budgetTier: BudgetChoice = 'all',
): Promise<RecommendResponse> {
  void analysis; // the mock returns the same picks for every analysis
  const products = PICKS[budgetTier].map((id) => {
    const product = CATALOGUE.find((p) => p.id === id);
    if (!product) throw new Error(`Mock product ${id} is not in the catalogue.`);
    return { ...product, why: WHY[id] };
  });
  return { products };
}
