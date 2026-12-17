import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CONFIDENCES,
  MAX_CONCERNS,
  MAX_ZONES,
  PHOTO_QUALITY_REASONS,
  SENSITIVITY_FLAGS,
  SEVERITIES,
  ZONES,
  parseAnalysis,
  qualityFail,
  validateAnalysis,
} from '../lib/contract.ts';
import { QUALITY_MESSAGES } from '../lib/qualityMessages.ts';
import { ZONE_CODES } from '../lib/recommendInput.ts';
import { CONCERN_TYPES, SKIN_TYPES } from '../lib/catalogue.ts';
import { SPEC_EXAMPLE } from './analyzeFakes.ts';

// The SPEC section 8 vocabularies, written out here so that the tests do not trust the module.
const SPEC = {
  skin_type: ['oily', 'dry', 'combination', 'normal'],
  concern: ['acne', 'dark_spots', 'pigmentation', 'enlarged_pores', 'dryness', 'oiliness', 'fine_lines', 'redness', 'dark_circles'],
  severity: ['mild', 'moderate', 'severe'],
  zone: ['forehead', 'nose', 'left_cheek', 'right_cheek', 'chin', 'under_eyes', 't_zone'],
  flag: ['redness', 'irritation', 'none'],
  confidence: ['low', 'medium', 'high'],
  reason: ['too_dark', 'blurry', 'face_not_visible', 'multiple_faces', 'filter_detected'],
} as const;

/** A fresh valid usable answer that each test can change. */
function good(): Record<string, unknown> {
  return JSON.parse(JSON.stringify({ ...SPEC_EXAMPLE, summary: 'Two sentences. Here.' }));
}

function mutate(change: (answer: Record<string, any>) => void): unknown { // eslint-disable-line @typescript-eslint/no-explicit-any
  const answer = good();
  change(answer);
  return answer;
}

test('the SPEC section 8 example is valid and keeps the section 8 field order (FR3.4)', () => {
  const result = validateAnalysis({ ...SPEC_EXAMPLE });
  assert.equal(result.ok, true);
  assert.deepEqual(result.ok && result.analysis, { ...SPEC_EXAMPLE, summary: null });
  assert.deepEqual(Object.keys(result.ok ? result.analysis : {}), [
    'photo_quality', 'skin_type', 'concerns', 'sensitivity_flags', 'referral_flag', 'confidence', 'summary',
  ]);
});

test('the exported vocabularies are exactly the SPEC section 8 lists', () => {
  assert.deepEqual([...SKIN_TYPES], [...SPEC.skin_type]);
  assert.deepEqual([...CONCERN_TYPES], [...SPEC.concern]);
  assert.deepEqual([...SEVERITIES], [...SPEC.severity]);
  assert.deepEqual([...ZONES], [...SPEC.zone]);
  assert.deepEqual([...ZONE_CODES], [...ZONES]);
  assert.deepEqual([...SENSITIVITY_FLAGS], [...SPEC.flag]);
  assert.deepEqual([...CONFIDENCES], [...SPEC.confidence]);
  assert.deepEqual([...PHOTO_QUALITY_REASONS], [...SPEC.reason]);
  assert.deepEqual(Object.keys(QUALITY_MESSAGES).sort(), [...SPEC.reason].sort());
  assert.equal(MAX_CONCERNS, 9);
  assert.equal(MAX_ZONES, 7);
});

test('every vocabulary value of every field is accepted', () => {
  for (const skin of SPEC.skin_type) {
    assert.equal(validateAnalysis(mutate((a) => { a.skin_type = skin; })).ok, true, skin);
  }
  for (const type of SPEC.concern) {
    for (const severity of SPEC.severity) {
      const answer = mutate((a) => { a.concerns = [{ type, severity, zones: [...SPEC.zone] }]; });
      assert.equal(validateAnalysis(answer).ok, true, `${type} ${severity}`);
    }
  }
  for (const zone of SPEC.zone) {
    assert.equal(validateAnalysis(mutate((a) => { a.concerns[0].zones = [zone]; })).ok, true, zone);
  }
  for (const flag of SPEC.flag) {
    assert.equal(validateAnalysis(mutate((a) => { a.sensitivity_flags = [flag]; })).ok, true, flag);
  }
  for (const confidence of SPEC.confidence) {
    assert.equal(validateAnalysis(mutate((a) => { a.confidence = confidence; })).ok, true, confidence);
  }
  for (const referral of [true, false]) {
    assert.equal(validateAnalysis(mutate((a) => { a.referral_flag = referral; })).ok, true);
  }
});

test('an unknown value in any field makes the whole answer invalid', () => {
  const cases: Array<[string, (a: Record<string, any>) => void]> = [ // eslint-disable-line @typescript-eslint/no-explicit-any
    ['skin_type', (a) => { a.skin_type = 'sensitive'; }],
    ['concern type', (a) => { a.concerns[0].type = 'wrinkles'; }],
    ['severity', (a) => { a.concerns[0].severity = 'extreme'; }],
    ['zone', (a) => { a.concerns[0].zones = ['neck']; }],
    ['flag', (a) => { a.sensitivity_flags = ['burning']; }],
    ['confidence', (a) => { a.confidence = 'certain'; }],
    ['case differs', (a) => { a.skin_type = 'Oily'; }],
  ];
  for (const [label, change] of cases) {
    assert.deepEqual(validateAnalysis(mutate(change)), { ok: false }, label);
  }
});

test('a wrong type or a missing required field makes the answer invalid', () => {
  const cases: Array<[string, (a: Record<string, any>) => void]> = [ // eslint-disable-line @typescript-eslint/no-explicit-any
    ['skin_type number', (a) => { a.skin_type = 1; }],
    ['skin_type missing', (a) => { delete a.skin_type; }],
    ['skin_type null while usable', (a) => { a.skin_type = null; }],
    ['concerns object', (a) => { a.concerns = {}; }],
    ['concerns missing', (a) => { delete a.concerns; }],
    ['concern item string', (a) => { a.concerns = ['acne']; }],
    ['severity missing', (a) => { delete a.concerns[0].severity; }],
    ['zones string', (a) => { a.concerns[0].zones = 'chin'; }],
    ['zones missing', (a) => { delete a.concerns[0].zones; }],
    ['flags string', (a) => { a.sensitivity_flags = 'redness'; }],
    ['flags missing', (a) => { delete a.sensitivity_flags; }],
    ['referral string', (a) => { a.referral_flag = 'false'; }],
    ['referral missing', (a) => { delete a.referral_flag; }],
    ['confidence missing', (a) => { delete a.confidence; }],
    ['photo_quality missing', (a) => { delete a.photo_quality; }],
    ['photo_quality string', (a) => { a.photo_quality = 'ok'; }],
    ['usable string', (a) => { a.photo_quality.usable = 'true'; }],
    ['usable missing', (a) => { delete a.photo_quality.usable; }],
  ];
  for (const [label, change] of cases) {
    assert.deepEqual(validateAnalysis(mutate(change)), { ok: false }, label);
  }
  for (const value of [null, undefined, 'text', 5, [], [good()]]) {
    assert.deepEqual(validateAnalysis(value), { ok: false }, String(value));
  }
});

test('unknown extra fields are dropped at every level', () => {
  const answer = mutate((a) => {
    a.extra = 'x';
    a.photo_quality.note = 'y';
    a.concerns[0].colour = 'red';
    a.diagnosis = 'eczema';
  });
  const result = validateAnalysis(answer);
  assert.equal(result.ok, true);
  const text = JSON.stringify(result.ok && result.analysis);
  for (const leaked of ['extra', 'note', 'colour', 'diagnosis', 'eczema']) {
    assert.equal(text.includes(leaked), false, leaked);
  }
  assert.deepEqual(result.ok && result.analysis.photo_quality, { usable: true, reason: null });
});

test('at most 9 concerns and at most 7 zones per concern', () => {
  const concern = (type: string) => ({ type, severity: 'mild', zones: ['chin'] });
  const nine = mutate((a) => { a.concerns = SPEC.concern.map(concern); });
  assert.equal(validateAnalysis(nine).ok, true);
  const ten = mutate((a) => { a.concerns = [...SPEC.concern.map(concern), concern('acne')]; });
  assert.deepEqual(validateAnalysis(ten), { ok: false });

  const sevenZones = mutate((a) => { a.concerns[0].zones = [...SPEC.zone]; });
  assert.equal(validateAnalysis(sevenZones).ok, true);
  const eightZones = mutate((a) => { a.concerns[0].zones = [...SPEC.zone, 'chin']; });
  assert.deepEqual(validateAnalysis(eightZones), { ok: false });
});

test('sensitivity flags: an empty list and ["none"] are both kept as given', () => {
  const empty = validateAnalysis(mutate((a) => { a.sensitivity_flags = []; }));
  assert.deepEqual(empty.ok && empty.analysis.sensitivity_flags, []);
  const none = validateAnalysis(mutate((a) => { a.sensitivity_flags = ['none']; }));
  assert.deepEqual(none.ok && none.analysis.sensitivity_flags, ['none']);
  const both = validateAnalysis(mutate((a) => { a.sensitivity_flags = ['redness', 'irritation']; }));
  assert.deepEqual(both.ok && both.analysis.sensitivity_flags, ['redness', 'irritation']);
});

test('usable true keeps the analysis: filter_detected stays, the other valid reasons are cleared, an unknown one is invalid', () => {
  for (const reason of ['not_a_reason', '', 0, false]) {
    assert.deepEqual(validateAnalysis(mutate((a) => { a.photo_quality.reason = reason; })), { ok: false }, String(reason));
  }
  // A filtered photo that could be read: the whole analysis and the reason are kept, so the
  // upload page can warn. The other four contradict "usable" and are cleared.
  for (const reason of SPEC.reason) {
    const kept = validateAnalysis(mutate((a) => { a.photo_quality.reason = reason; }));
    const expected = reason === 'filter_detected' ? reason : null;
    assert.deepEqual(kept.ok && kept.analysis, { ...good(), photo_quality: { usable: true, reason: expected } }, reason);
  }
  const omitted = validateAnalysis(mutate((a) => { delete a.photo_quality.reason; }));
  assert.deepEqual(omitted.ok && omitted.analysis.photo_quality, { usable: true, reason: null });
});

test('usable false needs one of the five reasons and becomes the fixed quality-fail shape', () => {
  for (const reason of SPEC.reason) {
    // Whatever else the model sent is replaced, never passed on.
    const noisy = {
      photo_quality: { usable: false, reason },
      skin_type: 'oily',
      concerns: [{ type: 'acne', severity: 'severe', zones: ['chin'] }],
      sensitivity_flags: ['redness'],
      referral_flag: true,
      confidence: 'high',
      summary: 'Looks fine.',
    };
    assert.deepEqual(validateAnalysis(noisy), {
      ok: true,
      analysis: {
        photo_quality: { usable: false, reason },
        skin_type: null,
        concerns: [],
        sensitivity_flags: [],
        referral_flag: false,
        confidence: 'low',
        summary: null,
      },
    }, reason);
    assert.deepEqual(qualityFail(reason).photo_quality, { usable: false, reason });
  }
  for (const reason of [null, undefined, 'unknown', 'dark', 5]) {
    assert.deepEqual(validateAnalysis({ photo_quality: { usable: false, reason } }), { ok: false }, String(reason));
  }
  assert.deepEqual(Object.keys(qualityFail('blurry')), [
    'photo_quality', 'skin_type', 'concerns', 'sensitivity_flags', 'referral_flag', 'confidence', 'summary',
  ]);
});

test('summary is carried as a string or null; a missing summary is null; another type is invalid', () => {
  const text = validateAnalysis(mutate((a) => { a.summary = 'One. Two.'; }));
  assert.equal(text.ok && text.analysis.summary, 'One. Two.');
  const nothing = validateAnalysis(mutate((a) => { a.summary = null; }));
  assert.equal(nothing.ok && nothing.analysis.summary, null);
  const missing = validateAnalysis(mutate((a) => { delete a.summary; }));
  assert.equal(missing.ok && missing.analysis.summary, null);
  for (const bad of [5, true, ['x'], { a: 1 }]) {
    assert.deepEqual(validateAnalysis(mutate((a) => { a.summary = bad; })), { ok: false });
  }
});

test('parseAnalysis reads JSON text and rejects anything that is not a valid answer', () => {
  assert.equal(parseAnalysis(JSON.stringify(good())).ok, true);
  for (const text of ['', 'not json', '{"a":', '[]', 'null', '"x"', '{}', '<html></html>']) {
    assert.deepEqual(parseAnalysis(text), { ok: false }, text);
  }
});
