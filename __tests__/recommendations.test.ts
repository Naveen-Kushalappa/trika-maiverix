import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BUDGET_OPTIONS,
  DEFAULT_BUDGET,
  EMPTY_STEP_NOTE,
  MAX_PRODUCTS,
  buildStepSections,
  formatPrice,
  needsDermatologistBanner,
  outOfTierLabel,
  productImageSrc,
} from '../lib/recommendations.ts';
import type { RecommendedProduct } from '../lib/recommendations.ts';
import type { PriceTier, ProductStep } from '../lib/catalogue.ts';

function product(
  id: string,
  step: ProductStep,
  tier: PriceTier = 'budget',
  outside_budget = false,
): RecommendedProduct {
  return {
    id,
    name: `Product ${id}`,
    brand: 'Brand',
    step,
    price_inr: 400,
    tier,
    skin_types: ['normal'],
    key_ingredients: ['glycerin'],
    all_ingredients: ['aqua', 'glycerin'],
    targets: ['dryness'],
    fragrance_free: true,
    why: 'Glycerin keeps skin moist.',
    outside_budget,
  };
}

test('BUDGET_OPTIONS lists all, budget, mid, premium with the price bands (FR1.1)', () => {
  assert.deepEqual(
    BUDGET_OPTIONS.map((o) => o.value),
    ['all', 'budget', 'mid', 'premium'],
  );
  assert.deepEqual(
    BUDGET_OPTIONS.map((o) => o.label),
    ['All', 'Budget', 'Mid', 'Premium'],
  );
  assert.deepEqual(
    BUDGET_OPTIONS.slice(1).map((o) => o.band),
    ['under ₹500', '₹500–1,500', 'above ₹1,500'],
  );
});

test('DEFAULT_BUDGET is all (FR1.2)', () => {
  assert.equal(DEFAULT_BUDGET, 'all');
});

test('buildStepSections groups by step in order with the right labels (FR2.1)', () => {
  const sections = buildStepSections([
    product('s', 'sunscreen'),
    product('m', 'moisturiser'),
    product('t', 'treatment'),
    product('c', 'cleanser'),
  ]);
  assert.deepEqual(
    sections.map((s) => s.step),
    ['cleanser', 'treatment', 'moisturiser', 'sunscreen'],
  );
  assert.deepEqual(
    sections.map((s) => s.label),
    ['Cleanser', 'Treatment', 'Moisturiser', 'Sunscreen'],
  );
  assert.deepEqual(
    sections.map((s) => s.products.map((p) => p.id)),
    [['c'], ['t'], ['m'], ['s']],
  );
});

test('buildStepSections keeps at most 6 products in total (FR2.2)', () => {
  assert.equal(MAX_PRODUCTS, 6);
  const many = [
    product('c1', 'cleanser'),
    product('c2', 'cleanser'),
    product('t1', 'treatment'),
    product('t2', 'treatment'),
    product('m1', 'moisturiser'),
    product('m2', 'moisturiser'),
    product('s1', 'sunscreen'),
    product('s2', 'sunscreen'),
  ];
  const shown = buildStepSections(many).flatMap((s) => s.products);
  assert.equal(shown.length, 6);
});

test('a step with no product is marked empty, with the note text (FR4.1)', () => {
  const sections = buildStepSections([product('c', 'cleanser'), product('s', 'sunscreen')]);
  const byStep = Object.fromEntries(sections.map((s) => [s.step, s.empty]));
  assert.deepEqual(byStep, { cleanser: false, treatment: true, moisturiser: true, sunscreen: false });
  assert.equal(EMPTY_STEP_NOTE, 'No safe product found for this step');
});

test('outOfTierLabel follows the outside_budget flag and names the real band (FR8.3)', () => {
  assert.equal(outOfTierLabel(product('s', 'sunscreen', 'mid', true), 'premium'), 'Mid range (₹500–1,500)');
  assert.equal(outOfTierLabel(product('s', 'sunscreen', 'budget', true), 'mid'), 'Budget (under ₹500)');
  assert.equal(outOfTierLabel(product('s', 'sunscreen', 'premium', true), 'budget'), 'Premium (above ₹1,500)');
});

test('outOfTierLabel is null for a product inside the budget or when no tier was chosen (FR8.3)', () => {
  assert.equal(outOfTierLabel(product('s', 'sunscreen', 'mid', false), 'mid'), null);
  assert.equal(outOfTierLabel(product('s', 'sunscreen', 'premium', true), 'all'), null);
  // The flag decides, not a comparison of tiers.
  assert.equal(outOfTierLabel(product('s', 'sunscreen', 'mid', false), 'premium'), null);
});

test('formatPrice shows rupees with a thousands separator (FR3.1)', () => {
  assert.equal(formatPrice(349), '₹349');
  assert.equal(formatPrice(1500), '₹1,500');
});

test('buildStepSections numbers the steps 1 to 4, also when a step is empty (redesign FR2.2)', () => {
  const numbers = (products: RecommendedProduct[]) =>
    buildStepSections(products).map((s) => [s.step, s.number]);
  const expected = [
    ['cleanser', 1],
    ['treatment', 2],
    ['moisturiser', 3],
    ['sunscreen', 4],
  ];
  assert.deepEqual(numbers([product('c', 'cleanser'), product('t', 'treatment')]), expected);
  assert.deepEqual(numbers([product('s', 'sunscreen')]), expected);
  assert.deepEqual(numbers([]), expected);
});

test('productImageSrc returns a path inside the app unchanged (redesign FR1.2)', () => {
  for (const image_url of ['/products/c003.webp', '/c003.png']) {
    assert.equal(productImageSrc({ image_url }), image_url);
  }
});

test('productImageSrc returns null for anything but a plain path inside the app (redesign FR1.3, NFR2)', () => {
  assert.equal(productImageSrc({}), null);
  const rejected = [
    '',
    '//host/x.png',
    '/\\host/x.png',
    'data:image/png;base64,AAAA',
    'products/x.png',
    // next/image throws on these two, which would take the page down.
    '/products/x.png?v=2',
    '/products/x.png ',
  ];
  for (const image_url of rejected) {
    assert.equal(productImageSrc({ image_url }), null, image_url);
  }
});

test('productImageSrc returns an https:// URL unchanged (image-fix regression)', () => {
  assert.equal(productImageSrc({ image_url: 'https://scdn.speedsize.com/x.webp' }), 'https://scdn.speedsize.com/x.webp');
  assert.equal(productImageSrc({ image_url: 'http://example.com/x.png' }), 'http://example.com/x.png');
});

test('needsDermatologistBanner is true for referral_flag or a severe concern (FR6.1)', () => {
  const mild = [{ severity: 'mild' }, { severity: 'moderate' }];
  assert.equal(needsDermatologistBanner({ referral_flag: true, concerns: [] }), true);
  assert.equal(needsDermatologistBanner({ referral_flag: false, concerns: [...mild, { severity: 'severe' }] }), true);
  assert.equal(needsDermatologistBanner({ referral_flag: false, concerns: mild }), false);
});
