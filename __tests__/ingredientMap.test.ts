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
  // Catalogue names that have no canonical concept and so match nothing. Any name that is
  // neither canonical nor on this list fails the test, so a new catalogue name is noticed
  // (contract review finding R-02) and the owners decide: add a synonym, or add it here.
  const noConcept = new Set([
    'aqua',
    'dimethicone',
    'titanium_dioxide',
    'zinc_oxide',
    'avobenzone',
    'octocrylene',
    'mexoryl_400',
    'vitamin_e',
    'ferulic_acid',
    'chamomile_extract',
    'green_tea_extract',
    'watermelon_extract',
    // Owner decision pending: peptide_complex may belong to peptides, shea_butter to heavy_occlusives.
    'peptide_complex',
    'shea_butter',
  ]);
  for (const name of names) {
    const resolved = isIngredientId(toIngredientId(name));
    assert.equal(resolved, !noConcept.has(name), name);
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

// ---- u2: concern look-for and avoid tables (FR2 to FR6) ----

import { AVOID, LOOK_FOR, avoid, lookFor } from '../lib/ingredientMap.ts';
import { CONCERN_TYPES, type ConcernType } from '../lib/catalogue.ts';

// FR3.1, FR4.1: the table rows, written out literally from entities.md.
const EXPECTED_LOOK_FOR: Record<ConcernType, string[]> = {
  acne: ['azelaic_acid', 'benzoyl_peroxide', 'niacinamide', 'salicylic_acid'],
  dark_spots: ['alpha_arbutin', 'niacinamide', 'tranexamic_acid', 'vitamin_c'],
  pigmentation: [
    'alpha_arbutin',
    'azelaic_acid',
    'kojic_acid',
    'niacinamide',
    'tranexamic_acid',
    'vitamin_c',
  ],
  enlarged_pores: ['niacinamide', 'salicylic_acid', 'zinc_pca'],
  dryness: ['ceramides', 'glycerin', 'hyaluronic_acid', 'squalane'],
  oiliness: ['niacinamide', 'salicylic_acid', 'zinc_pca'],
  fine_lines: ['peptides', 'retinol', 'vitamin_c'],
  redness: ['azelaic_acid', 'centella', 'panthenol'],
  dark_circles: ['caffeine', 'vitamin_c'],
};

const EXPECTED_AVOID: Record<ConcernType, string[]> = {
  acne: ['fragrance', 'heavy_occlusives'],
  dark_spots: ['fragrance'],
  pigmentation: ['fragrance'],
  enlarged_pores: ['heavy_occlusives'],
  dryness: [
    'benzoyl_peroxide',
    'clay',
    'glycolic_acid',
    'retinal',
    'retinol',
    'salicylic_acid',
    'sulfur',
  ],
  oiliness: ['heavy_occlusives'],
  fine_lines: [],
  redness: [
    'adapalene',
    'benzoyl_peroxide',
    'fragrance',
    'glycolic_acid',
    'hydroquinone',
    'kojic_acid',
    'lactic_acid',
    'retinal',
    'retinol',
    'tea_tree_oil',
    'vitamin_c',
  ],
  dark_circles: [],
};

test('LOOK_FOR and AVOID have exactly the nine concern keys (FR2.1, FR2.2, BR1.1, BR1.2)', () => {
  assert.equal(CONCERN_TYPES.length, 9);
  for (const table of [LOOK_FOR, AVOID]) {
    assert.deepEqual(Object.keys(table).sort(), [...CONCERN_TYPES].sort());
    for (const concern of CONCERN_TYPES) {
      assert.ok(Array.isArray(table[concern]), concern);
    }
  }
});

test('every table row equals the entities.md table (FR3.1, FR4.1, BR2.1, BR3.1)', () => {
  for (const concern of CONCERN_TYPES) {
    assert.deepEqual([...LOOK_FOR[concern]], EXPECTED_LOOK_FOR[concern], `look-for ${concern}`);
    assert.deepEqual([...AVOID[concern]], EXPECTED_AVOID[concern], `avoid ${concern}`);
  }
});

test('no look-for list holds adapalene or hydroquinone (FR3.2, BR2.2)', () => {
  for (const concern of CONCERN_TYPES) {
    assert.equal(LOOK_FOR[concern].includes('adapalene'), false, concern);
    assert.equal(LOOK_FOR[concern].includes('hydroquinone'), false, concern);
  }
});

test('every table ID is canonical and the vague SPEC section 9 entries resolve (FR4.2, BR3.2)', () => {
  for (const table of [LOOK_FOR, AVOID]) {
    for (const concern of CONCERN_TYPES) {
      assert.equal(new Set(table[concern]).size, table[concern].length, `duplicate in ${concern}`);
      for (const id of table[concern]) assert.equal(isIngredientId(id), true, `${concern}: ${id}`);
    }
  }
  assert.equal(AVOID.acne.includes('heavy_occlusives'), true);
  for (const id of ['glycolic_acid', 'lactic_acid', 'retinol', 'retinal']) {
    assert.equal(AVOID.redness.includes(id as (typeof AVOID.redness)[number]), true, id);
  }
});

test('both tables and every row are frozen; changes throw in strict mode (NFR2.3)', () => {
  for (const table of [LOOK_FOR, AVOID]) {
    assert.equal(Object.isFrozen(table), true);
    for (const concern of CONCERN_TYPES) assert.equal(Object.isFrozen(table[concern]), true, concern);
    assert.throws(() => {
      (table.acne as unknown as string[]).push('x');
    }, TypeError);
    assert.throws(() => {
      (table as unknown as Record<string, unknown>).acne = [];
    }, TypeError);
    assert.throws(() => {
      (table as unknown as Record<string, unknown>).extra = [];
    }, TypeError);
  }
  assert.deepEqual([...LOOK_FOR.acne], EXPECTED_LOOK_FOR.acne);
});

test('lookFor worked examples: union minus the avoid lists of the same concerns (FR5.1 to FR5.3, BR4.1)', () => {
  assert.deepEqual(lookFor(['acne']), [
    'azelaic_acid',
    'benzoyl_peroxide',
    'niacinamide',
    'salicylic_acid',
  ]);
  assert.deepEqual(lookFor(['acne', 'redness']), [
    'azelaic_acid',
    'centella',
    'niacinamide',
    'panthenol',
    'salicylic_acid',
  ]);
  assert.deepEqual(lookFor(['acne', 'dryness']), [
    'azelaic_acid',
    'ceramides',
    'glycerin',
    'hyaluronic_acid',
    'niacinamide',
    'squalane',
  ]);
  assert.deepEqual(lookFor(['redness', 'dark_spots']), [
    'alpha_arbutin',
    'azelaic_acid',
    'centella',
    'niacinamide',
    'panthenol',
    'tranexamic_acid',
  ]);
  assert.deepEqual(lookFor([]), []);
});

test('lookFor and avoid never share an ID, for every concern and every pair (BR4.2)', () => {
  const sets: ConcernType[][] = CONCERN_TYPES.map((c) => [c]);
  for (const a of CONCERN_TYPES) for (const b of CONCERN_TYPES) sets.push([a, b]);
  for (const concerns of sets) {
    const avoided = new Set<string>(avoid(concerns, ['none']));
    for (const id of lookFor(concerns)) {
      assert.equal(avoided.has(id), false, `${concerns.join('+')}: ${id}`);
    }
  }
});

test('avoid unions the concern lists and adds fragrance for redness or irritation (FR6.1 to FR6.3, BR5.1, BR5.2)', () => {
  assert.deepEqual(avoid([], ['irritation']), ['fragrance']);
  assert.deepEqual(avoid([], ['redness']), ['fragrance']);
  assert.deepEqual(avoid([], ['none']), []);
  assert.deepEqual(avoid(['dark_circles'], ['none']), []);
  assert.deepEqual(avoid(['dark_circles'], ['redness']), ['fragrance']);
  assert.deepEqual(avoid(['acne'], []), ['fragrance', 'heavy_occlusives']);
  assert.deepEqual(avoid(['enlarged_pores'], ['none']), ['heavy_occlusives']);
  assert.deepEqual(avoid(['enlarged_pores'], ['irritation']), ['fragrance', 'heavy_occlusives']);
  assert.deepEqual(avoid(['acne', 'redness'], ['redness', 'irritation']), [
    'adapalene',
    'benzoyl_peroxide',
    'fragrance',
    'glycolic_acid',
    'heavy_occlusives',
    'hydroquinone',
    'kojic_acid',
    'lactic_acid',
    'retinal',
    'retinol',
    'tea_tree_oil',
    'vitamin_c',
  ]);
});

test('results are sorted, de-duplicated, fresh and repeatable (BR6.1, NFR2.1, NFR2.2)', () => {
  const concerns: ConcernType[] = ['pigmentation', 'dark_spots', 'redness', 'acne'];
  for (const result of [lookFor(concerns), avoid(concerns, ['redness', 'irritation'])]) {
    assert.deepEqual(result, [...result].sort());
    assert.equal(new Set(result).size, result.length);
  }
  const first = lookFor(['acne']);
  first.push('x' as never);
  first.length = 0;
  assert.equal(lookFor(['acne']).length, 4);
  const firstAvoid = avoid(['acne'], []);
  firstAvoid.pop();
  assert.deepEqual(avoid(['acne'], []), ['fragrance', 'heavy_occlusives']);
  assert.deepEqual(lookFor(['acne', 'acne', 'acne']), lookFor(['acne']));
  assert.deepEqual(
    avoid(['acne', 'acne'], ['redness', 'redness', 'irritation']),
    avoid(['acne'], ['irritation']),
  );
  assert.deepEqual(lookFor(['acne', 'redness']), lookFor(['redness', 'acne']));
  assert.deepEqual(lookFor(concerns), lookFor(concerns));
  assert.deepEqual(avoid(concerns, ['none']), avoid(concerns, ['none']));
});

test('unknown and odd input never throws and is dropped (BR6.2, NFR1.3, NFR1.4)', () => {
  const odd = ['constructor', '__proto__', 'toString', 'hasOwnProperty', 'nope', ''];
  assert.deepEqual(lookFor(odd as never), []);
  assert.deepEqual(avoid(odd as never, odd as never), []);
  assert.deepEqual(lookFor(['acne', 'nope', null, 7, undefined] as never), lookFor(['acne']));
  assert.deepEqual(avoid(['acne', null, 7] as never, [null, 'nope', 'redness'] as never), [
    'fragrance',
    'heavy_occlusives',
  ]);
  for (const bad of [undefined, null, 'acne', 42, {}, true]) {
    assert.deepEqual(lookFor(bad as never), []);
    assert.deepEqual(avoid(bad as never, bad as never), []);
    assert.deepEqual(avoid(['acne'], bad as never), ['fragrance', 'heavy_occlusives']);
    assert.deepEqual(avoid(bad as never, ['irritation']), ['fragrance']);
  }
});
