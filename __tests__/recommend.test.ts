import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as m from '../lib/recommend.ts';
import { candidates, pickByStep, score } from '../lib/recommend.ts';
import {
  PRICE_TIERS,
  PRODUCT_STEPS,
  type Catalogue,
  type CatalogueProduct,
  type PriceTier,
} from '../lib/catalogue.ts';
import { avoid, toIngredientId, type SensitivityFlag } from '../lib/ingredientMap.ts';
import { ALLERGENS } from '../lib/userEdits.ts';

// ---- Fixtures (small inline catalogue; every product satisfies CatalogueProduct) ----

function product(over: Partial<CatalogueProduct> & { id: string }): CatalogueProduct {
  return {
    name: `Product ${over.id}`,
    brand: 'Test',
    step: 'cleanser',
    price_inr: 300,
    tier: 'budget',
    skin_types: ['oily', 'dry', 'combination', 'normal'],
    key_ingredients: [],
    all_ingredients: [],
    targets: [],
    fragrance_free: true,
    ...over,
  };
}

type Analysis = {
  skin_type: 'oily' | 'dry' | 'combination' | 'normal';
  concerns: Array<{ type: string; severity: 'mild' | 'moderate' | 'severe' }>;
  sensitivity_flags: SensitivityFlag[];
};

function analysis(
  skin_type: Analysis['skin_type'],
  concerns: Analysis['concerns'],
  sensitivity_flags: SensitivityFlag[] = ['none'],
): Analysis {
  return { skin_type, concerns, sensitivity_flags };
}

const ids = (list: ReadonlyArray<{ id: string }>) => list.map((p) => p.id);

// ---- FR1: candidates ----

test('candidates keeps catalogue order, drops other skin types, empty catalogue gives [] (FR1.1, FR1.2)', () => {
  const catalogue: Catalogue = [
    product({ id: 'z1', skin_types: ['oily'] }),
    product({ id: 'a1', skin_types: ['dry'] }),
    product({ id: 'm1', skin_types: ['oily', 'dry'] }),
  ];
  const result = candidates(analysis('oily', []), catalogue);
  assert.deepEqual(ids(result), ['z1', 'm1']);
  assert.deepEqual(candidates(analysis('oily', []), []), []);
});

test('candidates drops a product whose ingredient name resolves to an avoided ID (FR1.3)', () => {
  const catalogue: Catalogue = [
    product({ id: 'bad', all_ingredients: ['Aqua', 'Salicylic Acid (BHA)'] }),
    product({ id: 'ok', all_ingredients: ['Aqua', 'Glycerin'] }),
  ];
  const result = candidates(analysis('dry', [{ type: 'dryness', severity: 'mild' }]), catalogue);
  assert.deepEqual(ids(result), ['ok']);
});

test('fragrance_free false is dropped when fragrance is avoided, kept otherwise (FR1.4)', () => {
  const catalogue: Catalogue = [
    product({ id: 'scented', fragrance_free: false }),
    product({ id: 'plain', fragrance_free: true }),
  ];
  const flagged = analysis('dry', [{ type: 'dark_circles', severity: 'mild' }], ['redness']);
  assert.deepEqual(ids(candidates(flagged, catalogue)), ['plain']);
  const unflagged = analysis('dry', [{ type: 'dark_circles', severity: 'mild' }], ['none']);
  assert.deepEqual(ids(candidates(unflagged, catalogue)), ['scented', 'plain']);
});

test('a budget tier keeps only that tier; no tier keeps all (FR1.5)', () => {
  const catalogue: Catalogue = PRICE_TIERS.map((tier) => product({ id: `p_${tier}`, tier }));
  const a = analysis('normal', []);
  for (const tier of PRICE_TIERS) {
    assert.deepEqual(ids(candidates(a, catalogue, tier)), [`p_${tier}`]);
  }
  assert.deepEqual(ids(candidates(a, catalogue)), ['p_budget', 'p_mid', 'p_premium']);
});

// ---- FR2: score ----

test('score adds 3 times the severity weight per matching concern (FR2.1)', () => {
  const p = product({ id: 's', targets: ['acne', 'redness', 'dryness'] });
  assert.equal(score(p, analysis('oily', [{ type: 'acne', severity: 'mild' }])), 3);
  assert.equal(score(p, analysis('oily', [{ type: 'acne', severity: 'moderate' }])), 6);
  assert.equal(score(p, analysis('oily', [{ type: 'acne', severity: 'severe' }])), 9);
  const two = analysis('oily', [
    { type: 'acne', severity: 'severe' },
    { type: 'redness', severity: 'mild' },
    { type: 'fine_lines', severity: 'severe' },
  ]);
  assert.equal(score(p, two), 12);
});

test('score adds 1 per distinct look-for ingredient; repeats and unknowns count once or never (FR2.2, FR2.3)', () => {
  const p = product({
    id: 's',
    targets: ['acne'],
    key_ingredients: ['Niacinamide (Vitamin B3)', 'niacinamide', 'Salicylic Acid', 'aqua', 'Glycerin'],
  });
  // acne look-for: azelaic_acid, benzoyl_peroxide, niacinamide, salicylic_acid -> 2 distinct hits.
  assert.equal(score(p, analysis('oily', [{ type: 'acne', severity: 'mild' }])), 3 + 2);
  // A repeated concern counts once, at the higher severity.
  const repeated = analysis('oily', [
    { type: 'acne', severity: 'mild' },
    { type: 'acne', severity: 'severe' },
    { type: 'acne', severity: 'moderate' },
  ]);
  assert.equal(score(p, repeated), 9 + 2);
  // An unknown concern is ignored; no concerns gives 0.
  const unknown = analysis('oily', [{ type: 'wrinkles', severity: 'severe' }]);
  assert.equal(score(p, unknown), 0);
  assert.equal(score(p, analysis('oily', [])), 0);
  const result = score(p, repeated);
  assert.ok(Number.isInteger(result) && result >= 0);
});

// ---- FR3: pickByStep ----

test('one pick per step in PRODUCT_STEPS order, best score first, ties by price then id (FR3.1, FR3.2)', () => {
  const a = analysis('oily', [{ type: 'acne', severity: 'mild' }]);
  const list: CatalogueProduct[] = [
    product({ id: 's1', step: 'sunscreen', targets: ['acne'] }),
    product({ id: 'm1', step: 'moisturiser', targets: ['acne'] }),
    product({ id: 't1', step: 'treatment', targets: ['acne'] }),
    // cleansers: c_hi scores highest though dearest; the next two tie on score and price.
    product({ id: 'c_hi', targets: ['acne', 'oiliness'], price_inr: 900 }),
    product({ id: 'c_b', targets: ['acne'], price_inr: 200 }),
    product({ id: 'c_a', targets: ['acne'], price_inr: 200 }),
    product({ id: 'c_cheap', targets: [], price_inr: 100 }),
  ];
  // c_hi targets acne only for this analysis (oiliness is not a user concern), so it ties
  // with c_a and c_b on score 3: the cheaper, then the smaller id, wins.
  const picked = pickByStep(list, a);
  assert.deepEqual(ids(picked), ['c_a', 't1', 'm1', 's1']);
  assert.deepEqual(
    picked.map((p) => p.step),
    [...PRODUCT_STEPS],
  );
  // Higher score beats a lower price.
  const b = analysis('oily', [
    { type: 'acne', severity: 'mild' },
    { type: 'oiliness', severity: 'mild' },
  ]);
  assert.equal(pickByStep(list, b)[0].id, 'c_hi');
});

test('a second treatment needs two concerns and a new concern covered (FR3.3)', () => {
  const t1 = product({ id: 't1', step: 'treatment', targets: ['acne'] });
  const t2 = product({ id: 't2', step: 'treatment', targets: ['dark_spots'] });
  const t3 = product({ id: 't3', step: 'treatment', targets: ['acne'], price_inr: 900 });
  const two = analysis('oily', [
    { type: 'acne', severity: 'severe' },
    { type: 'dark_spots', severity: 'mild' },
  ]);
  const treatments = (list: CatalogueProduct[], a: Analysis) =>
    ids(pickByStep(list, a).filter((p) => p.step === 'treatment'));
  assert.deepEqual(treatments([t1, t2], two), ['t1', 't2']);
  // The second-best covers no concern the top one lacks: one treatment.
  assert.deepEqual(treatments([t1, t3], two), ['t1']);
  // A single concern never gets a second treatment.
  assert.deepEqual(treatments([t1, t2], analysis('oily', [{ type: 'acne', severity: 'severe' }])), ['t1']);
  // Two requests for the same concern are one concern.
  const same = analysis('oily', [
    { type: 'acne', severity: 'severe' },
    { type: 'acne', severity: 'mild' },
  ]);
  assert.deepEqual(treatments([t1, t2], same), ['t1']);
});

test('a step empty in the requested tier is relaxed and flagged outside_budget (FR3.4, FR3.5, FR3.6)', () => {
  const a = analysis('normal', [{ type: 'dryness', severity: 'mild' }]);
  const list: CatalogueProduct[] = [
    product({ id: 'c1', step: 'cleanser', tier: 'budget' }),
    product({ id: 'c2', step: 'cleanser', tier: 'premium', price_inr: 1600, targets: ['dryness'] }),
    product({ id: 's1', step: 'sunscreen', tier: 'mid', price_inr: 700 }),
  ];
  const budget = pickByStep(list, a, { budgetTier: 'budget' });
  // In-tier product wins even though the premium one scores higher.
  assert.deepEqual(ids(budget), ['c1', 's1']);
  assert.deepEqual(
    budget.map((p) => p.outside_budget),
    [false, true],
  );
  // No tier requested: nothing is outside budget and the best score wins.
  const none = pickByStep(list, a);
  assert.deepEqual(ids(none), ['c2', 's1']);
  assert.ok(none.every((p) => p.outside_budget === false));
  // Sunscreen is present whenever one is safe.
  assert.ok(budget.some((p) => p.step === 'sunscreen'));
});

test('safety rules are never relaxed: a step stays empty when only unsafe products remain (FR3.5)', () => {
  const a = analysis('dry', [{ type: 'redness', severity: 'mild' }], ['redness']);
  const catalogue: Catalogue = [
    product({ id: 'c1', step: 'cleanser', tier: 'budget' }),
    product({ id: 's_scented', step: 'sunscreen', tier: 'mid', fragrance_free: false }),
    product({ id: 's_wrong_skin', step: 'sunscreen', tier: 'mid', skin_types: ['oily'] }),
    product({ id: 's_acid', step: 'sunscreen', tier: 'mid', all_ingredients: ['Retinol'] }),
  ];
  const safe = candidates(a, catalogue);
  const picked = pickByStep(safe, a, { budgetTier: 'budget' });
  assert.deepEqual(ids(picked), ['c1']);
  assert.deepEqual(pickByStep([], a, { budgetTier: 'mid' }), []);
});

// ---- FR4, NFR1, NFR2 ----

test('the module exports candidates, score and pickByStep as named exports only (FR4.2, NFR5)', () => {
  assert.equal(typeof m.candidates, 'function');
  assert.equal(typeof m.score, 'function');
  assert.equal(typeof m.pickByStep, 'function');
  assert.equal('default' in m, false);
});

test('inputs are never changed and results are new objects (NFR2)', () => {
  const catalogue: Catalogue = [
    product({ id: 'c1', targets: ['acne'] }),
    product({ id: 't1', step: 'treatment', targets: ['acne'], tier: 'mid' }),
  ];
  const a = analysis('oily', [{ type: 'acne', severity: 'mild' }]);
  const before = JSON.stringify([catalogue, a]);
  const deepFreeze = (value: unknown): void => {
    if (value !== null && typeof value === 'object') {
      Object.freeze(value);
      for (const child of Object.values(value)) deepFreeze(child);
    }
  };
  deepFreeze(catalogue);
  deepFreeze(a);
  const cands = candidates(a, catalogue, 'budget');
  const picked = pickByStep(candidates(a, catalogue), a, { budgetTier: 'budget' });
  score(catalogue[0], a);
  assert.equal(JSON.stringify([catalogue, a]), before);
  assert.equal(cands.length, 1);
  assert.ok(picked.length > 0);
  for (const p of picked) assert.ok(!catalogue.includes(p as CatalogueProduct));
  assert.deepEqual(pickByStep(catalogue, a), pickByStep(catalogue, a));
});

test('empty concerns, unknown values and a missing tier never throw (NFR1, NFR2)', () => {
  const catalogue: Catalogue = [product({ id: 'c1' }), product({ id: 's1', step: 'sunscreen' })];
  const empty = analysis('normal', []);
  assert.deepEqual(ids(pickByStep(candidates(empty, catalogue), empty)), ['c1', 's1']);
  const odd = {
    skin_type: 'martian',
    concerns: [{ type: 'constructor', severity: 'severe' }, { type: '__proto__', severity: 'bogus' }],
    sensitivity_flags: ['nope'],
  } as never;
  assert.deepEqual(candidates(odd, catalogue), []);
  assert.deepEqual(pickByStep([], odd), []);
  assert.equal(score(catalogue[0], odd), 0);
  assert.deepEqual(pickByStep(catalogue, empty, undefined).length, 2);
});

// ---- T4 on the real catalogue (SPEC section 13) ----

const REAL: Catalogue = JSON.parse(readFileSync('data/catalogue.json', 'utf8'));

const T4_CASES: Array<[string, Analysis]> = [
  ['acne, oily', analysis('oily', [{ type: 'acne', severity: 'moderate' }])],
  [
    'redness with flag',
    analysis('dry', [{ type: 'redness', severity: 'severe' }], ['redness']),
  ],
  ['dryness', analysis('dry', [{ type: 'dryness', severity: 'mild' }])],
  [
    'severe multi-concern',
    analysis(
      'combination',
      [
        { type: 'acne', severity: 'severe' },
        { type: 'redness', severity: 'moderate' },
        { type: 'dark_spots', severity: 'severe' },
        { type: 'fine_lines', severity: 'mild' },
      ],
      ['redness', 'irritation'],
    ),
  ],
  [
    'normal with dark circles',
    analysis('normal', [{ type: 'dark_circles', severity: 'mild' }], ['irritation']),
  ],
];

test('T4: no picked product has an avoided ingredient and sunscreen is always present', () => {
  assert.equal(REAL.length, 63);
  for (const [label, a] of T4_CASES) {
    const avoided = new Set<string>(
      avoid(
        a.concerns.map((c) => c.type) as never,
        a.sensitivity_flags,
      ),
    );
    const picked = pickByStep(candidates(a, REAL), a);
    assert.ok(picked.some((p) => p.step === 'sunscreen'), `${label}: no sunscreen`);
    for (const step of ['cleanser', 'moisturiser'] as const) {
      assert.equal(picked.filter((p) => p.step === step).length, 1, `${label}: ${step}`);
    }
    for (const p of picked) {
      assert.ok(p.skin_types.includes(a.skin_type), `${label}: skin type of ${p.id}`);
      for (const name of p.all_ingredients) {
        assert.equal(avoided.has(toIngredientId(name)), false, `${label}: ${p.id} has ${name}`);
      }
      if (avoided.has('fragrance')) assert.equal(p.fragrance_free, true, `${label}: ${p.id}`);
    }
  }
});

test('T4: a requested budget tier is respected unless outside_budget says otherwise', () => {
  for (const [label, a] of T4_CASES) {
    for (const tier of PRICE_TIERS as readonly PriceTier[]) {
      const picked = pickByStep(candidates(a, REAL), a, { budgetTier: tier });
      assert.ok(picked.some((p) => p.step === 'sunscreen'), `${label}/${tier}: no sunscreen`);
      for (const p of picked) {
        assert.equal(p.outside_budget, p.tier !== tier, `${label}/${tier}: ${p.id}`);
      }
    }
  }
  // Budget skin that has in-tier products for every step stays fully in budget.
  const a = analysis('oily', [{ type: 'acne', severity: 'moderate' }]);
  const picked = pickByStep(candidates(a, REAL), a, { budgetTier: 'budget' });
  assert.ok(picked.every((p) => p.tier === 'budget' && p.outside_budget === false));
});

// ---- allergies (FR3.2, NFR4) ----

test('allergies: a flagged ingredient is never in a candidate; no allergies changes nothing', () => {
  const a = analysis('oily', []);
  const withRetinol = product({ id: 'r', all_ingredients: ['aqua', 'retinol'] });
  const plain = product({ id: 'p', all_ingredients: ['aqua', 'glycerin'] });
  const shop = [withRetinol, plain];
  assert.deepEqual(candidates(a, shop, undefined, ['retinol']).map((p) => p.id), ['p']);
  assert.deepEqual(candidates(a, shop).map((p) => p.id), ['r', 'p']);
  assert.deepEqual(candidates(a, shop, undefined, []).map((p) => p.id), ['r', 'p']);
  assert.deepEqual(candidates(a, shop, 'budget', ['retinol']).map((p) => p.id), ['p']);
});

test('allergies: a flagged ingredient is matched through the ingredient lookup, not the raw text', () => {
  const a = analysis('oily', []);
  const vitC = product({ id: 'v', all_ingredients: ['aqua', 'Ascorbic Acid'] });
  assert.deepEqual(candidates(a, [vitC], undefined, ['vitamin_c']), []);
});

test('allergies: a flagged fragrance also drops products not marked fragrance-free', () => {
  const a = analysis('oily', []);
  const scented = product({ id: 's', fragrance_free: false, all_ingredients: ['aqua'] });
  const free = product({ id: 'f', fragrance_free: true, all_ingredients: ['aqua'] });
  assert.deepEqual(candidates(a, [scented, free], undefined, ['fragrance']).map((p) => p.id), ['f']);
  assert.deepEqual(candidates(a, [scented, free]).map((p) => p.id), ['s', 'f']);
});

test('allergies: on the real catalogue no pick holds a flagged ingredient, for every skin type and budget tier', () => {
  const sets: string[][] = [
    ['fragrance'],
    ['salicylic_acid', 'niacinamide'],
    ['retinol', 'vitamin_c', 'avobenzone'],
    ['zinc_oxide', 'shea_butter', 'tea_tree_oil'],
    ALLERGENS.map((x) => x.id),
  ];
  for (const skin of ['oily', 'dry', 'combination', 'normal'] as const) {
    const a = analysis(skin, [{ type: 'acne', severity: 'moderate' }, { type: 'dark_spots', severity: 'mild' }]);
    for (const allergies of sets) {
      for (const tier of [undefined, ...PRICE_TIERS] as const) {
        const picked = pickByStep(
          candidates(a, REAL, undefined, allergies),
          a,
          tier ? { budgetTier: tier } : undefined,
        );
        for (const p of picked) {
          const where = `${skin}/${tier}/${allergies.join('+')}: ${p.id}`;
          for (const name of p.all_ingredients) {
            assert.equal(allergies.includes(toIngredientId(name)), false, `${where} has ${name}`);
          }
          if (allergies.includes('fragrance')) assert.equal(p.fragrance_free, true, where);
        }
      }
    }
  }
});
