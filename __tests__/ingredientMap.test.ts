import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  INGREDIENT_IDS,
  INGREDIENT_MAP_REVIEWED,
  INGREDIENT_MAP_SOURCES,
  INGREDIENT_SYNONYMS,
  isIngredientId,
  toIngredientId,
} from '../lib/ingredientMap.ts';

// FR1.1: the 34 IDs of ingredient_guide.json, copied from requirements.md.
const EXPECTED_IDS = [
  'salicylic_acid',
  'benzoyl_peroxide',
  'adapalene',
  'azelaic_acid',
  'sulfur',
  'niacinamide',
  'vitamin_c',
  'alpha_arbutin',
  'tranexamic_acid',
  'kojic_acid',
  'licorice_extract',
  'hydroquinone',
  'glycolic_acid',
  'lactic_acid',
  'mandelic_acid',
  'retinol',
  'retinal',
  'bakuchiol',
  'peptides',
  'hyaluronic_acid',
  'glycerin',
  'ceramides',
  'urea',
  'squalane',
  'panthenol',
  'centella',
  'colloidal_oatmeal',
  'allantoin',
  'zinc_pca',
  'clay',
  'tea_tree_oil',
  'caffeine',
  'fragrance',
  'heavy_occlusives',
] as const;

function normalise(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

test('INGREDIENT_IDS holds exactly the 34 canonical IDs, each once (FR1.1, BR1.1)', () => {
  assert.equal(INGREDIENT_IDS.length, 34);
  assert.equal(new Set(INGREDIENT_IDS).size, 34);
  assert.deepEqual([...INGREDIENT_IDS].sort(), [...EXPECTED_IDS].sort());
});

test('INGREDIENT_IDS is frozen: pushing throws (FR1.2, NFR2.2, NFR5.1)', () => {
  assert.equal(Object.isFrozen(INGREDIENT_IDS), true);
  assert.throws(() => {
    (INGREDIENT_IDS as unknown as string[]).push('x');
  }, TypeError);
  assert.equal(INGREDIENT_IDS.length, 34);
});

test('isIngredientId is true for each ID and false for others (FR1.3, BR1.3)', () => {
  for (const id of EXPECTED_IDS) assert.equal(isIngredientId(id), true, id);
  assert.equal(isIngredientId('aqua'), false);
  assert.equal(isIngredientId(''), false);
  assert.equal(isIngredientId('Niacinamide'), false);
  assert.equal(isIngredientId('constructor'), false);
});

test('every canonical ID resolves to itself (BR2.3)', () => {
  for (const id of EXPECTED_IDS) assert.equal(toIngredientId(id), id, id);
});

test('case, spacing, punctuation and bracketed notes are ignored (FR7.2, BR2.1)', () => {
  for (const name of [
    'Salicylic Acid (BHA)',
    'salicylic acid',
    'SALICYLIC-ACID',
    '  Salicylic   Acid  ',
    'BHA',
    'Salicylic Acid [2%]',
  ]) {
    assert.equal(toIngredientId(name), 'salicylic_acid', name);
  }
});

test('requirement examples and catalogue names resolve (FR7.3, BR2.5)', () => {
  const examples: Array<[string, string]> = [
    ['Niacinamide (Vitamin B3)', 'niacinamide'],
    ['Ethyl Ascorbic Acid (Vitamin C Derivative)', 'vitamin_c'],
    ['L-Ascorbic Acid', 'vitamin_c'],
    ['Panthenol (Vitamin B5)', 'panthenol'],
    ['D-Panthenol', 'panthenol'],
    ['Centella Asiatica (Cica)', 'centella'],
    ['Retinaldehyde', 'retinal'],
    ['Sodium Hyaluronate', 'hyaluronic_acid'],
    ['ceramide_np', 'ceramides'],
    ['niacinamide', 'niacinamide'],
    ['glycerin', 'glycerin'],
    ['zinc_pca', 'zinc_pca'],
    ['hyaluronic_acid', 'hyaluronic_acid'],
    ['salicylic_acid', 'salicylic_acid'],
  ];
  for (const [name, id] of examples) assert.equal(toIngredientId(name), id, name);

  let names: string[];
  try {
    const catalogue = JSON.parse(readFileSync('data/catalogue.json', 'utf8')) as Array<{
      key_ingredients: string[];
      all_ingredients: string[];
    }>;
    names = [...new Set(catalogue.flatMap((p) => [...p.key_ingredients, ...p.all_ingredients]))];
  } catch {
    names = ['salicylic_acid', 'niacinamide', 'aqua', 'glycerin', 'zinc_pca', 'ceramide_np'];
  }
  assert.ok(names.length > 0);
  // Names with no canonical concept stay non-canonical (BR2.5).
  for (const name of ['aqua', 'dimethicone', 'titanium_dioxide', 'zinc_oxide']) {
    assert.equal(isIngredientId(toIngredientId(name)), false, name);
  }
  for (const name of names) {
    if (['aqua', 'dimethicone', 'titanium_dioxide', 'zinc_oxide'].includes(name)) continue;
    assert.equal(isIngredientId(toIngredientId(name)), true, name);
  }
});

test('avoid-only names map to their nearest guide ID (FR7.4, BR2.5)', () => {
  for (const name of [
    'Coconut Oil',
    'Isopropyl Myristate',
    'Mineral Oil',
    'Heavy Shea Butter',
    'Petrolatum (full face)',
  ]) {
    assert.equal(toIngredientId(name), 'heavy_occlusives', name);
  }
  for (const name of ['Fragrance/Parfum', 'Parfum', 'Heavy Fragrance', 'Essential Oils']) {
    assert.equal(toIngredientId(name), 'fragrance', name);
  }
});

test('an unknown name gives a non-canonical best guess (FR7.5, BR2.4)', () => {
  const guess = toIngredientId('Zinc Oxide (Mineral SPF)');
  assert.equal(guess, 'zinc_oxide');
  assert.equal(isIngredientId(guess), false);
  assert.equal(toIngredientId('Some New Thing'), 'some_new_thing');
});

test('edge input never throws and returns only a-z, 0-9 and _ (NFR1.4, BR2.4)', () => {
  const inputs = [
    '',
    '   ',
    '---',
    'ニアシン',
    'Niacinamide (unclosed',
    'unopened) Niacinamide',
    '((((a))))',
    '[a (b] c)',
    'constructor',
    '__proto__',
    'toString',
    'x'.repeat(10000),
    '(a)'.repeat(5000),
  ];
  for (const input of inputs) {
    const out = toIngredientId(input);
    assert.match(out, /^[a-z0-9_]*$/);
  }
  assert.equal(toIngredientId(''), '');
  assert.equal(toIngredientId('---'), '');
  assert.equal(toIngredientId('ニアシン'), '');
  assert.equal(toIngredientId('constructor'), 'constructor');
  assert.equal(toIngredientId('__proto__'), 'proto');
  assert.equal(toIngredientId('toString'), 'tostring');
  // Unbalanced bracket keeps the rest as text.
  assert.equal(toIngredientId('Niacinamide (unclosed'), 'niacinamide_unclosed');
});

test('the synonym list has unique, normalised names and canonical targets (BR2.6)', () => {
  const seen = new Set<string>();
  for (const [name, id] of INGREDIENT_SYNONYMS) {
    assert.equal(name, normalise(name), `not normalised: ${name}`);
    assert.notEqual(name, '', 'empty name');
    assert.equal(seen.has(name), false, `duplicate: ${name}`);
    seen.add(name);
    assert.equal(isIngredientId(id), true, `bad target for ${name}`);
  }
});

test('toIngredientId is deterministic (NFR2.1)', () => {
  for (const name of ['Salicylic Acid (BHA)', 'Zinc Oxide', '', 'Parfum']) {
    assert.equal(toIngredientId(name), toIngredientId(name));
  }
});

test('the unreviewed marker is false and names its sources (FR8.1, BR3.1)', () => {
  assert.equal(INGREDIENT_MAP_REVIEWED, false);
  const joined = INGREDIENT_MAP_SOURCES.join(' | ');
  assert.match(joined, /ingredient_guide\.json/);
  assert.match(joined, /ingredients\.json/);
  assert.match(joined, /SPEC/);
  assert.match(joined, /section 9|§9/);
});
