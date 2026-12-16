import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getRecommendations } from '../lib/mockRecommend.ts';
import type { RecommendAnalysis } from '../lib/mockRecommend.ts';
import type { CatalogueProduct } from '../lib/catalogue.ts';
import type { BudgetChoice } from '../lib/recommendations.ts';

const CHOICES = ['all', 'budget', 'mid', 'premium'] as const satisfies readonly BudgetChoice[];

const catalogue = JSON.parse(readFileSync('data/catalogue.json', 'utf8')) as CatalogueProduct[];

const analysis: RecommendAnalysis = {
  skin_type: 'oily',
  concerns: [{ type: 'acne', severity: 'mild', zones: ['forehead'] }],
  sensitivity_flags: ['none'],
  referral_flag: false,
  confidence: 'high',
  summary: null,
};

test('every mock product is its catalogue entry plus a non-empty why (FR5.3)', async () => {
  for (const choice of CHOICES) {
    const { products } = await getRecommendations(analysis, choice);
    for (const { why, ...rest } of products) {
      assert.deepEqual(rest, catalogue.find((p) => p.id === rest.id), `${choice}: ${rest.id}`);
      assert.equal(typeof why, 'string');
      assert.ok(why.trim().length > 0, `${choice}: ${rest.id} has no why`);
    }
  }
});

test('every choice returns 3 to 6 products (FR2.2)', async () => {
  for (const choice of CHOICES) {
    const { products } = await getRecommendations(analysis, choice);
    assert.ok(products.length >= 3 && products.length <= 6, `${choice}: ${products.length}`);
  }
});

test('every response has one sunscreen; budget and mid stay in their tier (FR4.2)', async () => {
  for (const choice of CHOICES) {
    const { products } = await getRecommendations(analysis, choice);
    assert.equal(products.filter((p) => p.step === 'sunscreen').length, 1, choice);
  }
  for (const choice of ['budget', 'mid'] as const) {
    const { products } = await getRecommendations(analysis, choice);
    assert.ok(products.every((p) => p.tier === choice), choice);
  }
});

test('premium has no treatment and takes its sunscreen from the mid tier (FR4.1, FR4.2)', async () => {
  const { products } = await getRecommendations(analysis, 'premium');
  assert.equal(products.filter((p) => p.step === 'treatment').length, 0);
  assert.equal(products.find((p) => p.step === 'sunscreen')?.tier, 'mid');
});

test('getRecommendations resolves to an object with a products array (FR5.3)', async () => {
  const response = await getRecommendations(analysis);
  assert.ok(Array.isArray(response.products));
  assert.ok(response.products.length > 0);
});

test('every why sentence names only ingredients in its product key_ingredients (FR3.1)', async () => {
  const allNames = new Set(catalogue.flatMap((p) => p.key_ingredients));
  for (const choice of CHOICES) {
    const { products } = await getRecommendations(analysis, choice);
    for (const p of products) {
      const text = p.why.toLowerCase();
      for (const name of allNames) {
        const spoken = name.replaceAll('_', ' ');
        if (text.includes(spoken)) {
          assert.ok(p.key_ingredients.includes(name), `${p.id} why names ${spoken}`);
        }
      }
    }
  }
});
