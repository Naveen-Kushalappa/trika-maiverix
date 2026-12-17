import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkSummary, settleSummary, templateSummary } from '../lib/analyzeSummary.ts';
import { CLAIM_WORDS } from '../lib/recommendWhy.ts';
import { SPEC_EXAMPLE, GOOD_SUMMARY } from './analyzeFakes.ts';
import type { UsableAnalysis } from '../lib/contract.ts';

/** The SPEC example as a usable result: acne (chin, forehead), dark spots (both cheeks), redness flag. */
function result(over: Partial<UsableAnalysis> = {}): UsableAnalysis {
  return { ...JSON.parse(JSON.stringify(SPEC_EXAMPLE)), summary: null, ...over } as UsableAnalysis;
}

const quiet = (over: Partial<UsableAnalysis> = {}) =>
  result({ concerns: [], sensitivity_flags: [], skin_type: 'normal', ...over });

// ---- sentence endings and length (FR4.2) ----

test('2 to 4 sentence endings are accepted; 1 and 5 are rejected', () => {
  const r = quiet();
  assert.equal(checkSummary('Your skin looks normal. It is fine.', r), null);
  assert.equal(checkSummary('Your skin looks normal. It is fine. Good. Great.', r), null);
  assert.equal(checkSummary('Your skin looks normal.', r), 'endings');
  assert.equal(checkSummary('Your skin looks normal. It is fine. Good. Great. Fine.', r), 'endings');
  assert.equal(checkSummary('', r), 'empty');
  assert.equal(checkSummary('   ', r), 'empty');
});

test('the 600-character cap: 600 passes, 601 fails', () => {
  const r = quiet();
  const make = (length: number) => `Fine skin. ${'a'.repeat(length - 'Fine skin. '.length - 1)}.`;
  assert.equal(make(600).length, 600);
  assert.equal(checkSummary(make(600), r), null);
  assert.equal(checkSummary(make(601), r), 'length');
});

test('a decimal is not a sentence ending, and a closing quote or bracket still counts as one', () => {
  const r = quiet();
  assert.equal(checkSummary('A 0.3% change is fine. That is all.', r), null);
  assert.equal(checkSummary('A 0.3% change. 1.5 is fine.', r), null);
  assert.equal(checkSummary('Calm skin (very gentle.) "Light." Fine.', r), null);
  assert.equal(checkSummary('Calm skin. Light and 0.5 fine.', r), null);
  // Four real endings plus a decimal is still four; five real endings is too many.
  assert.equal(checkSummary('One. Two. Three. Four 0.5 here.', r), null);
  assert.equal(checkSummary('One. Two. Three. Four. Five.', r), 'endings');
  assert.equal(checkSummary('Calm skin (so gentle.) "Light." Fine. Good. More.', r), 'endings');
});

// ---- medical-claim words (FR4.2) ----

test('every medical-claim word is rejected as a whole word, in any case', () => {
  const r = quiet();
  assert.ok(CLAIM_WORDS.length > 20);
  for (const word of CLAIM_WORDS) {
    assert.equal(checkSummary(`Your skin looks normal. This may ${word} things.`, r), 'claim', word);
    assert.equal(checkSummary(`Your skin looks normal. This may ${word.toUpperCase()} things.`, r), 'claim', word);
  }
});

test('"treatment" and words that only contain a claim word pass', () => {
  const r = quiet();
  assert.equal(checkSummary('Your skin looks normal. A gentle treatment routine is enough.', r), null);
  assert.equal(checkSummary('Your skin looks normal. It looks healthy and calm.', r), null);
  assert.equal(checkSummary('Your skin looks normal. Treatments are optional.', r), null);
});

// ---- terms absent from the structured result (FR4.2) ----

test('a concern named in the text but absent from the result is rejected; a present one passes', () => {
  const phrases: Record<string, string[]> = {
    acne: ['acne', 'breakouts', 'pimples'],
    dark_spots: ['dark spots'],
    pigmentation: ['pigmentation'],
    enlarged_pores: ['enlarged pores', 'pores'],
    dryness: ['dryness'],
    oiliness: ['oiliness', 'shine'],
    fine_lines: ['fine lines', 'wrinkles'],
    redness: ['redness'],
    dark_circles: ['dark circles'],
  };
  for (const [type, words] of Object.entries(phrases)) {
    for (const word of words) {
      const text = `Your skin looks normal. We saw some ${word} here.`;
      assert.equal(checkSummary(text, quiet()), 'unlisted_term', `${word} absent`);
      const present = quiet({ concerns: [{ type: type as never, severity: 'mild', zones: [] }] });
      assert.equal(checkSummary(text, present), null, `${word} present`);
    }
  }
});

test('a skin type named in the text but absent from the result is rejected; the right one passes', () => {
  for (const [name, type] of [['oily', 'oily'], ['dry', 'dry'], ['combination', 'combination'], ['normal', 'normal']] as const) {
    const text = `Your skin looks ${name}. It is fine.`;
    for (const other of ['oily', 'dry', 'combination', 'normal'] as const) {
      const expected = other === type ? null : 'unlisted_term';
      assert.equal(checkSummary(text, quiet({ skin_type: other })), expected, `${name} vs ${other}`);
    }
  }
});

test('a zone named in the text but absent from the result is rejected; a present one passes', () => {
  const phrases: Record<string, string[]> = {
    forehead: ['forehead'],
    nose: ['nose'],
    left_cheek: ['left cheek'],
    right_cheek: ['right cheek'],
    chin: ['chin'],
    under_eyes: ['under eyes', 'under-eye'],
    t_zone: ['t-zone'],
  };
  const acneOn = (zones: string[]) =>
    quiet({ concerns: [{ type: 'acne', severity: 'mild', zones: zones as never }] });
  for (const [zone, words] of Object.entries(phrases)) {
    for (const word of words) {
      const text = `Your skin looks normal. Acne sits on the ${word}.`;
      assert.equal(checkSummary(text, acneOn([])), 'unlisted_term', `${word} absent`);
      assert.equal(checkSummary(text, acneOn([zone])), null, `${word} present`);
    }
  }
  const text = 'Your skin looks normal. Acne sits on both cheeks.';
  assert.equal(checkSummary(text, acneOn(['chin'])), 'unlisted_term');
  assert.equal(checkSummary(text, acneOn(['right_cheek'])), null);
  assert.equal(checkSummary(text, acneOn(['left_cheek'])), null);
});

test('redness is allowed when the sensitivity flag says redness, even without a redness concern', () => {
  const text = 'Your skin looks normal. There is some redness.';
  assert.equal(checkSummary(text, quiet({ sensitivity_flags: ['redness'] })), null);
  assert.equal(checkSummary(text, quiet({ sensitivity_flags: ['irritation'] })), 'unlisted_term');
});

test('the good summary used across the tests passes for the SPEC example', () => {
  assert.equal(checkSummary(GOOD_SUMMARY, result()), null);
});

// ---- the template summary (FR4.2, FR4.3) ----

test('the template summary for the SPEC example is exactly this text', () => {
  assert.equal(
    templateSummary(result()),
    'Your skin type looks combination. We noticed mild acne on the chin and forehead and moderate dark spots on the left cheek and right cheek. We also saw some redness, so your skin may be sensitive.',
  );
});

test('the template covers no concerns, one, several, flags and the referral flag, and always passes the checks', () => {
  const base = quiet();
  assert.equal(
    templateSummary(base),
    'Your skin type looks normal. We did not see any clear skin concerns in this photo.',
  );
  const one = quiet({ skin_type: 'dry', concerns: [{ type: 'dryness', severity: 'severe', zones: ['nose'] }] });
  assert.equal(
    templateSummary(one),
    'Your skin type looks dry. We noticed severe dryness on the nose.',
  );
  const flagged = quiet({ sensitivity_flags: ['redness', 'irritation'], referral_flag: true });
  assert.equal(
    templateSummary(flagged),
    'Your skin type looks normal. We did not see any clear skin concerns in this photo. We also saw some redness and signs of irritation, so your skin may be sensitive. Something in your photo looks unusual, so please consider seeing a dermatologist.',
  );
  const irritation = quiet({ sensitivity_flags: ['irritation'] });
  assert.ok(templateSummary(irritation).includes('We also saw some signs of irritation, so your skin may be sensitive.'));
  assert.equal(templateSummary(quiet({ sensitivity_flags: ['none'] })).includes('sensitive'), false);
});

test('the template passes the same checks for every skin type, concern, zone, flag and for a full result', () => {
  const concerns = ['acne', 'dark_spots', 'pigmentation', 'enlarged_pores', 'dryness', 'oiliness', 'fine_lines', 'redness', 'dark_circles'];
  const zones = ['forehead', 'nose', 'left_cheek', 'right_cheek', 'chin', 'under_eyes', 't_zone'];
  const results: UsableAnalysis[] = [];
  for (const skin of ['oily', 'dry', 'combination', 'normal'] as const) {
    results.push(quiet({ skin_type: skin }));
    for (const type of concerns) {
      for (const zone of zones) {
        results.push(quiet({ skin_type: skin, concerns: [{ type: type as never, severity: 'moderate', zones: [zone as never] }] }));
      }
    }
  }
  const full = quiet({
    skin_type: 'combination',
    sensitivity_flags: ['redness', 'irritation'],
    referral_flag: true,
    concerns: concerns.map((type) => ({ type: type as never, severity: 'severe' as const, zones: zones as never })),
  });
  results.push(full);
  for (const flags of [['none'], ['redness'], ['irritation'], ['redness', 'irritation']] as const) {
    for (const referral of [false, true]) {
      results.push(quiet({ sensitivity_flags: [...flags], referral_flag: referral }));
    }
  }
  for (const r of results) {
    const text = templateSummary(r);
    assert.equal(checkSummary(text, r), null, text);
    assert.ok(text.length <= 600, text.length.toString());
  }
  // A long result still gives a short summary that says there is more.
  assert.ok(templateSummary(full).length < 450);
  assert.ok(/among others/.test(templateSummary(full)));
});

// ---- settling the summary of a validated answer (FR4.2, FR4.3) ----

test('a good model summary is kept (trimmed); a failing one is replaced by the template', () => {
  const kept = settleSummary(result({ summary: `  ${GOOD_SUMMARY}  ` }));
  assert.equal(kept.summary, GOOD_SUMMARY);
  const bad = settleSummary(result({ summary: 'This cream will cure your acne. Really.' }));
  assert.equal(bad.summary, templateSummary(result()));
  const missing = settleSummary(result({ summary: null }));
  assert.equal(missing.summary, templateSummary(result()));
  assert.equal(settleSummary(result({ summary: 'One long sentence only.' })).summary, templateSummary(result()));
});

test('the summary is null when the photo is unusable', () => {
  const unusable = {
    photo_quality: { usable: false, reason: 'blurry' },
    skin_type: null,
    concerns: [],
    sensitivity_flags: [],
    referral_flag: false,
    confidence: 'low',
    summary: 'Something the model said. Twice.',
  } as const;
  assert.equal(settleSummary(unusable as never).summary, null);
});
