import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ALLERGENS,
  EDITS_KEY,
  applyEdits,
  cleanAllergies,
  hasEdits,
  readEdits,
} from '../lib/userEdits.ts';
import { isIngredientId, toIngredientId } from '../lib/ingredientMap.ts';

const analysis = {
  skin_type: 'oily',
  concerns: [
    { type: 'acne', severity: 'mild', zones: [] },
    { type: 'redness', severity: 'mild', zones: [] },
  ],
};

const NONE = { removed_concerns: [], allergies: [] };

// FR4.1

test('the sessionStorage key is df_edits', () => {
  assert.equal(EDITS_KEY, 'df_edits');
});

test('applyEdits changes the skin type and drops removed concerns, without changing the original', () => {
  const out = applyEdits(analysis, { skin_type: 'dry', removed_concerns: ['acne'], allergies: [] });
  assert.equal(out.skin_type, 'dry');
  assert.deepEqual(out.concerns.map((c) => c.type), ['redness']);
  assert.equal(analysis.skin_type, 'oily');
  assert.equal(analysis.concerns.length, 2);
});

test('applyEdits with no edits keeps everything', () => {
  assert.deepEqual(applyEdits(analysis, NONE), analysis);
});

test('readEdits: unreadable or unknown saved values mean no edits', () => {
  assert.deepEqual(readEdits(null), NONE);
  assert.deepEqual(readEdits(''), NONE);
  assert.deepEqual(readEdits('not json'), NONE);
  assert.deepEqual(readEdits('null'), NONE);
  const e = readEdits(
    JSON.stringify({ skin_type: 'purple', removed_concerns: ['acne', 5], allergies: ['retinol', 'lava'] }),
  );
  assert.equal(e.skin_type, undefined);
  assert.deepEqual(e.removed_concerns, ['acne']);
  assert.deepEqual(e.allergies, ['retinol']);
  assert.equal(readEdits(JSON.stringify({ skin_type: 'dry' })).skin_type, 'dry');
});

test('cleanAllergies keeps known ids once each, in list order', () => {
  assert.deepEqual(cleanAllergies(['retinol', 'fragrance', 'retinol', 'x', 4]), ['fragrance', 'retinol']);
  assert.deepEqual(cleanAllergies('fragrance'), []);
  assert.deepEqual(cleanAllergies(undefined), []);
});

test('hasEdits is true only when something changed', () => {
  assert.equal(hasEdits(NONE), false);
  assert.equal(hasEdits({ removed_concerns: [], allergies: ['retinol'] }), true);
  assert.equal(hasEdits({ skin_type: 'dry', removed_concerns: [], allergies: [] }), true);
  assert.equal(hasEdits({ removed_concerns: ['acne'], allergies: [] }), true);
});

test('there are fifteen allergy options and each is a real ingredient id used by the catalogue or the map', () => {
  assert.equal(ALLERGENS.length, 15);
  const catalogue = JSON.parse(readFileSync('data/catalogue.json', 'utf8')) as { all_ingredients: string[] }[];
  const used = new Set(catalogue.flatMap((p) => p.all_ingredients.map(toIngredientId)));
  for (const a of ALLERGENS) {
    assert.ok(isIngredientId(a.id) || used.has(a.id), a.id);
  }
});
