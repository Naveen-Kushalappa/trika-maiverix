// Product catalogue types — SPEC.md §9 "Product catalogue"

export const PRODUCT_STEPS = ['cleanser', 'treatment', 'moisturiser', 'sunscreen'] as const;
export type ProductStep = (typeof PRODUCT_STEPS)[number];

export const PRICE_TIERS = ['budget', 'mid', 'premium'] as const;
export type PriceTier = (typeof PRICE_TIERS)[number];

// Same skin-type and concern vocabularies as the analysis contract (SPEC.md §8),
// so a product's `skin_types` / `targets` always line up with an analysis result.
export const SKIN_TYPES = ['oily', 'dry', 'combination', 'normal'] as const;
export type SkinType = (typeof SKIN_TYPES)[number];

export const CONCERN_TYPES = [
  'acne',
  'dark_spots',
  'pigmentation',
  'enlarged_pores',
  'dryness',
  'oiliness',
  'fine_lines',
  'redness',
  'dark_circles',
] as const;
export type ConcernType = (typeof CONCERN_TYPES)[number];

export interface CatalogueProduct {
  id: string;
  name: string;
  brand: string;
  step: ProductStep;
  price_inr: number;
  tier: PriceTier;
  skin_types: SkinType[];
  key_ingredients: string[];
  all_ingredients: string[];
  targets: ConcernType[];
  fragrance_free: boolean;
  image_url?: string;
  /** When the product is used in a routine (AM/PM). */
  time_of_day?: ('AM' | 'PM')[];
  /** Position in a routine: 1 cleanser, 2 serum/treatment, 3 stronger treatment, 4 moisturiser, 5 sunscreen. */
  step_order?: number;
}

export type Catalogue = CatalogueProduct[];

/** Tier boundaries from SPEC.md §6 US-6 AC1 (INR). */
export function tierForPrice(price_inr: number): PriceTier {
  if (price_inr < 500) return 'budget';
  if (price_inr <= 1500) return 'mid';
  return 'premium';
}
