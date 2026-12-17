import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanRecommendBody, parseRecommendBody, ZONE_CODES } from '../lib/recommendInput.ts';
import { CONCERN_TYPES, SKIN_TYPES } from '../lib/catalogue.ts';

const valid = {
  skin_type: 'oily',
  concerns: [{ type: 'acne', severity: 'moderate', zones: ['chin', 'forehead'] }],
  sensitivity_flags: ['redness'],
  summary: 'Shiny T-zone with a few breakouts.',
};

type Cleaned = { ok: true; analysis: Record<string, unknown>; budgetTier: string | undefined };

function ok(body: unknown): Cleaned {
  const result = cleanRecommendBody(body) as { ok: boolean };
  assert.equal(result.ok, true, JSON.stringify(result));
  return result as Cleaned;
}

function refused(body: unknown): string | undefined {
  const result = cleanRecommendBody(body) as { ok: boolean; code?: string };
  assert.equal(result.ok, false);
  return result.code;
}

// FR1.1, FR2.x

test('a valid analysis is accepted with and without a budget tier', () => {
  const withTier = ok({ analysis: valid, budget_tier: 'mid' });
  assert.equal(withTier.budgetTier, 'mid');
  assert.equal(withTier.analysis.skin_type, 'oily');
  const without = ok({ analysis: valid });
  assert.equal(without.budgetTier, undefined);
});

// FR3.1

test('allergies: known ids are kept once in list order, unknown values are dropped, absent gives an empty list', () => {
  const clean = (allergies: unknown) =>
    (ok({ analysis: valid, allergies }) as unknown as { allergies: string[] }).allergies;
  assert.deepEqual(clean(['retinol', 'fragrance', 'retinol', 'lava', 7, '<script>']), ['fragrance', 'retinol']);
  assert.deepEqual(clean('retinol'), []);
  assert.deepEqual((ok({ analysis: valid }) as unknown as { allergies: string[] }).allergies, []);
  // The analysis itself is the same with or without allergies.
  assert.deepEqual(ok({ analysis: valid, allergies: ['retinol'] }).analysis, ok({ analysis: valid }).analysis);
});

test('invalid JSON text is refused as invalid_json', () => {
  assert.deepEqual(parseRecommendBody('{not json'), { ok: false, code: 'invalid_json' });
  assert.equal(parseRecommendBody('').ok, false);
  assert.equal(parseRecommendBody(JSON.stringify({ analysis: valid })).ok, true);
});

test('a missing analysis or one that is not an object is invalid_analysis', () => {
  assert.equal(refused({}), 'invalid_analysis');
  assert.equal(refused(null), 'invalid_analysis');
  assert.equal(refused([]), 'invalid_analysis');
  assert.equal(refused('text'), 'invalid_analysis');
  assert.equal(refused({ analysis: null }), 'invalid_analysis');
  assert.equal(refused({ analysis: [valid] }), 'invalid_analysis');
  assert.equal(refused({ analysis: 'oily' }), 'invalid_analysis');
});

test('skin_type must be one of the four catalogue skin types', () => {
  for (const skin of SKIN_TYPES) {
    assert.equal(ok({ analysis: { ...valid, skin_type: skin } }).analysis.skin_type, skin);
  }
  for (const bad of [null, undefined, 'Oily', 'sensitive', '', 7, ['oily'], { a: 1 }]) {
    assert.equal(refused({ analysis: { ...valid, skin_type: bad } }), 'invalid_analysis');
  }
});

test('an empty concerns array is valid; a missing one means none; a non-array is refused', () => {
  assert.deepEqual(ok({ analysis: { skin_type: 'dry', concerns: [] } }).analysis.concerns, []);
  assert.deepEqual(ok({ analysis: { skin_type: 'dry' } }).analysis.concerns, []);
  assert.equal(refused({ analysis: { skin_type: 'dry', concerns: 'acne' } }), 'invalid_analysis');
  assert.equal(refused({ analysis: { skin_type: 'dry', concerns: { type: 'acne' } } }), 'invalid_analysis');
});

test('unknown concern types and severities are ignored', () => {
  const analysis = {
    skin_type: 'dry',
    concerns: [
      { type: 'acne', severity: 'mild' },
      { type: 'wrinkles_of_doom', severity: 'severe' },
      { type: 'dryness', severity: 'extreme' },
      { type: 'constructor', severity: 'mild' },
      { type: 'redness', severity: 'toString' },
      null,
      'dryness',
      { type: 5, severity: 'mild' },
    ],
  };
  const concerns = ok({ analysis }).analysis.concerns as { type: string }[];
  assert.deepEqual(concerns.map((c) => c.type), ['acne']);
});

test('at most 9 concerns are read', () => {
  const many = [...CONCERN_TYPES, ...CONCERN_TYPES].map((type) => ({ type, severity: 'mild' }));
  assert.equal(many.length, 18);
  const concerns = ok({ analysis: { skin_type: 'oily', concerns: many } }).analysis.concerns as unknown[];
  assert.equal(concerns.length, 9);
});

test('sensitivity flags: absent means none, unknown ones are ignored', () => {
  assert.deepEqual(ok({ analysis: { skin_type: 'dry' } }).analysis.sensitivity_flags, []);
  const flags = ok({
    analysis: { skin_type: 'dry', sensitivity_flags: ['irritation', 'lava', 7, 'redness', 'irritation'] },
  }).analysis.sensitivity_flags;
  assert.deepEqual(flags, ['irritation', 'redness']);
  assert.deepEqual(
    ok({ analysis: { skin_type: 'dry', sensitivity_flags: 'redness' } }).analysis.sensitivity_flags,
    [],
  );
});

test('budget_tier: absent and "all" mean none; budget, mid and premium pass; others are refused', () => {
  assert.equal(ok({ analysis: valid, budget_tier: 'all' }).budgetTier, undefined);
  for (const tier of ['budget', 'mid', 'premium']) {
    assert.equal(ok({ analysis: valid, budget_tier: tier }).budgetTier, tier);
  }
  for (const bad of ['gold', 'Budget', '', 3, ['mid'], {}]) {
    assert.equal(refused({ analysis: valid, budget_tier: bad }), 'invalid_budget_tier');
  }
  // The analysis is judged first.
  assert.equal(refused({ analysis: null, budget_tier: 'gold' }), 'invalid_analysis');
});

test('summary: a string is kept and cut to 500, null stays null, other types are ignored', () => {
  assert.equal(ok({ analysis: valid }).analysis.summary, 'Shiny T-zone with a few breakouts.');
  const long = 'a'.repeat(900);
  const cut = ok({ analysis: { ...valid, summary: long } }).analysis.summary as string;
  assert.equal(cut.length, 500);
  assert.equal(ok({ analysis: { ...valid, summary: null } }).analysis.summary, null);
  assert.equal(ok({ analysis: { skin_type: 'dry' } }).analysis.summary, null);
  for (const bad of [42, true, ['a'], { a: 1 }]) {
    assert.equal(ok({ analysis: { ...valid, summary: bad } }).analysis.summary, null);
  }
});

test('zones are limited to the seven SPEC codes, at most 7 per concern; a wrong type is ignored', () => {
  assert.deepEqual([...ZONE_CODES].sort(), [
    'chin',
    'forehead',
    'left_cheek',
    'nose',
    'right_cheek',
    't_zone',
    'under_eyes',
  ]);
  const analysis = {
    skin_type: 'oily',
    concerns: [
      { type: 'acne', severity: 'mild', zones: ['nose', 'ear', 3, null, 'nose', ...ZONE_CODES, 'chin'] },
      { type: 'dryness', severity: 'mild', zones: 'nose' },
      { type: 'redness', severity: 'mild' },
    ],
  };
  const concerns = ok({ analysis }).analysis.concerns as { type: string; zones: string[] }[];
  const byType = Object.fromEntries(concerns.map((c) => [c.type, c.zones]));
  assert.equal(byType.acne.length, 7);
  assert.ok(byType.acne.every((z) => (ZONE_CODES as readonly string[]).includes(z)));
  assert.deepEqual(byType.dryness, []);
  assert.deepEqual(byType.redness, []);
});

test('unknown fields are dropped, at the top and inside the analysis', () => {
  const cleaned = ok({
    analysis: {
      ...valid,
      referral_flag: true,
      confidence: 'high',
      photo: 'data:image/png;base64,AAAA',
      concerns: [{ type: 'acne', severity: 'mild', zones: [], notes: 'secret', photo: 'x' }],
    },
    extra: 'dropped',
  });
  assert.deepEqual(Object.keys(cleaned.analysis).sort(), [
    'concerns',
    'sensitivity_flags',
    'skin_type',
    'summary',
  ]);
  assert.deepEqual(Object.keys((cleaned.analysis.concerns as object[])[0]).sort(), [
    'severity',
    'type',
    'zones',
  ]);
  assert.equal(JSON.stringify(cleaned).includes('secret'), false);
  assert.equal(JSON.stringify(cleaned).includes('base64'), false);
});

test('the cleaned analysis is stable: equal inputs in any concern order give equal text', () => {
  const a = { skin_type: 'oily', concerns: [
    { type: 'redness', severity: 'mild', zones: ['nose', 'chin'] },
    { type: 'acne', severity: 'severe', zones: ['chin'] },
  ] };
  const b = { skin_type: 'oily', concerns: [
    { type: 'acne', severity: 'severe', zones: ['chin'] },
    { type: 'redness', severity: 'mild', zones: ['chin', 'nose'] },
  ] };
  assert.equal(JSON.stringify(ok({ analysis: a }).analysis), JSON.stringify(ok({ analysis: b }).analysis));
  const types = (ok({ analysis: a }).analysis.concerns as { type: string }[]).map((c) => c.type);
  assert.deepEqual(types, ['acne', 'redness']);
});
