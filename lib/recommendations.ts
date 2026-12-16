// View logic for the product recommendations page (SPEC.md §6 US-6).
// Plain module: no React or Next imports, so node:test can load it.

import { PRODUCT_STEPS } from './catalogue.ts';
import type { CatalogueProduct, PriceTier, ProductStep } from './catalogue.ts';

export type BudgetChoice = 'all' | PriceTier;

/** A catalogue product as the recommend response returns it (SPEC.md §11). */
export type RecommendedProduct = CatalogueProduct & { why: string };

export const DEFAULT_BUDGET: BudgetChoice = 'all';

/** The most products the page shows in total (US-6 AC2). */
export const MAX_PRODUCTS = 6;

export const EMPTY_STEP_NOTE = 'No product in this budget';

export interface BudgetOption {
  value: BudgetChoice;
  label: string;
  band: string;
}

export const BUDGET_OPTIONS: readonly BudgetOption[] = [
  { value: 'all', label: 'All', band: 'every price' },
  { value: 'budget', label: 'Budget', band: 'under ₹500' },
  { value: 'mid', label: 'Mid', band: '₹500–1,500' },
  { value: 'premium', label: 'Premium', band: 'above ₹1,500' },
];

export const STEP_LABELS: Record<ProductStep, string> = {
  cleanser: 'Cleanser',
  treatment: 'Treatment',
  moisturiser: 'Moisturiser',
  sunscreen: 'Sunscreen',
};

const TIER_LABELS: Record<PriceTier, string> = {
  budget: 'Budget (under ₹500)',
  mid: 'Mid range (₹500–1,500)',
  premium: 'Premium (above ₹1,500)',
};

export interface StepSection {
  step: ProductStep;
  label: string;
  products: RecommendedProduct[];
  /** True when no product is shown for this step. */
  empty: boolean;
}

/** Price as shown on a card, for example ₹349 or ₹1,500. */
export function formatPrice(price_inr: number): string {
  return `₹${price_inr.toLocaleString('en-IN')}`;
}

/**
 * Group products under Cleanser, Treatment, Moisturiser, Sunscreen, in that
 * order, keeping at most MAX_PRODUCTS in total. Every step is returned; one
 * with no product is marked empty.
 */
export function buildStepSections(products: readonly RecommendedProduct[]): StepSection[] {
  const ordered = PRODUCT_STEPS.flatMap((step) => products.filter((p) => p.step === step));
  const kept = ordered.slice(0, MAX_PRODUCTS);
  return PRODUCT_STEPS.map((step) => {
    const inStep = kept.filter((p) => p.step === step);
    return { step, label: STEP_LABELS[step], products: inStep, empty: inStep.length === 0 };
  });
}

/**
 * The price band to show on a product from a tier other than the chosen one,
 * for example "Mid range (₹500–1,500)". Null when no label is needed.
 */
export function outOfTierLabel(product: Pick<CatalogueProduct, 'tier'>, choice: BudgetChoice): string | null {
  if (choice === 'all' || product.tier === choice) return null;
  return TIER_LABELS[product.tier];
}

/** True when the dermatologist banner must show (US-6, project safety rule). */
export function needsDermatologistBanner(analysis: {
  referral_flag: boolean;
  concerns: readonly { severity: string }[];
}): boolean {
  return analysis.referral_flag || analysis.concerns.some((c) => c.severity === 'severe');
}
