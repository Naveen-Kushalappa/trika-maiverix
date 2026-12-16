import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guardExplanation } from '../lib/explanationGuard.ts';
import type { Catalogue, CatalogueProduct } from '../lib/catalogue.ts';

const cleanser: CatalogueProduct = {
  id: 'c001',
  name: 'Example Salicylic Face Wash',
  brand: 'Example Brand',
  step: 'cleanser',
  price_inr: 349,
  tier: 'budget',
  skin_types: ['oily', 'combination'],
  key_ingredients: ['salicylic_acid', 'niacinamide'],
  all_ingredients: ['aqua', 'salicylic_acid', 'niacinamide', 'glycerin'],
  targets: ['acne', 'oiliness'],
  fragrance_free: true,
};

const moisturiser: CatalogueProduct = {
  id: 'm001',
  name: 'Example Ceramide Moisturiser',
  brand: 'Example Brand',
  step: 'moisturiser',
  price_inr: 899,
  tier: 'mid',
  skin_types: ['dry', 'normal'],
  key_ingredients: ['ceramide_np', 'hyaluronic_acid'],
  all_ingredients: ['aqua', 'ceramide_np', 'hyaluronic_acid', 'glycerin'],
  targets: ['dryness'],
  fragrance_free: true,
};

const catalogue: Catalogue = [cleanser, moisturiser];

// SPEC.md §13 T5: "Mention only products and ingredients that are actually in the catalogue entry"

test('passes an explanation that only names this product\'s own ingredients', () => {
  const result = guardExplanation(
    cleanser,
    'With salicylic acid and niacinamide, this helps clear congestion without over-drying.',
    catalogue
  );
  assert.equal(result.ok, true);
  assert.deepEqual(result.unverifiedMentions, []);
});

test('passes an explanation that names no ingredients at all', () => {
  const result = guardExplanation(cleanser, 'A great fit for oily, acne-prone skin.', catalogue);
  assert.equal(result.ok, true);
});

test('flags an ingredient from a different catalogue product', () => {
  const result = guardExplanation(
    cleanser,
    'Packed with hyaluronic acid to lock in moisture all day.',
    catalogue
  );
  assert.equal(result.ok, false);
  assert.deepEqual(result.unverifiedMentions, ['hyaluronic acid']);
});

test('is case-insensitive and ignores the underscore spelling', () => {
  const result = guardExplanation(cleanser, 'Contains Hyaluronic Acid for hydration.', catalogue);
  assert.equal(result.ok, false);
  assert.deepEqual(result.unverifiedMentions, ['hyaluronic acid']);
});

test('flags every unverified ingredient, not just the first', () => {
  const result = guardExplanation(
    cleanser,
    'Boosted with hyaluronic acid and ceramide np for extra hydration.',
    catalogue
  );
  assert.equal(result.ok, false);
  assert.ok(result.unverifiedMentions.includes('hyaluronic acid'));
  assert.ok(result.unverifiedMentions.includes('ceramide np'));
});

test('does not flag a product\'s own ingredients even when another product also has them', () => {
  const sharedIngredientCatalogue: Catalogue = [
    cleanser,
    { ...moisturiser, all_ingredients: [...moisturiser.all_ingredients, 'niacinamide'] },
  ];
  const result = guardExplanation(
    cleanser,
    'With niacinamide to calm redness.',
    sharedIngredientCatalogue
  );
  assert.equal(result.ok, true);
});
