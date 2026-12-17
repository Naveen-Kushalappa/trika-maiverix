import { test } from 'node:test';
import assert from 'node:assert/strict';
import { concernsFromFindings, highestSeverityOnly, rankConcerns, topConcerns, type SkinFindings } from '../lib/topConcerns.ts';

const none = { present: false, severity: 'mild' as const, zones: [] };

test('shows at most two concerns', () => {
  const findings: SkinFindings = {
    acne: { present: true, severity: 'mild', zones: ['chin'] },
    redness: { present: true, severity: 'mild', zones: [] },
    dark_spots: { present: true, severity: 'severe', zones: [] },
    swellness: { present: true, severity: 'severe', zones: [] },
    pores: { present: true, severity: 'severe', zones: [] },
  };
  assert.equal(topConcerns(findings, null).length, 2);
});

test('acne and redness come before other concerns, even more severe ones', () => {
  const findings: SkinFindings = {
    acne: { present: true, severity: 'mild', zones: [] },
    redness: none,
    dark_spots: { present: true, severity: 'severe', zones: [] },
    swellness: none,
    pores: { present: true, severity: 'severe', zones: [] },
  };
  assert.deepEqual(topConcerns(findings, null).map((c) => c.type), ['acne', 'dark_spots']);
});

test('inside the same group the higher severity shows first', () => {
  const findings: SkinFindings = {
    acne: { present: true, severity: 'mild', zones: [] },
    redness: { present: true, severity: 'severe', zones: [] },
    dark_spots: none,
    swellness: none,
    pores: none,
  };
  assert.deepEqual(topConcerns(findings, null).map((c) => c.type), ['redness', 'acne']);
});

test('concerns not detected are left out', () => {
  const findings: SkinFindings = { acne: none, redness: none, dark_spots: none, swellness: none, pores: none };
  assert.deepEqual(concernsFromFindings(findings), []);
  assert.deepEqual(topConcerns(findings, null), []);
});

test('falls back to the server concerns, ranked and capped, when there is no on-device analysis', () => {
  const server = [
    { type: 'pores', severity: 'severe' as const, zones: [] },
    { type: 'dark_spots', severity: 'moderate' as const, zones: [] },
    { type: 'acne', severity: 'mild' as const, zones: [] },
  ];
  assert.deepEqual(topConcerns(null, server).map((c) => c.type), ['acne', 'dark_spots']);
  assert.deepEqual(rankConcerns([]), []);
});

const c = (type: string, severity: 'mild' | 'moderate' | 'severe') => ({ type, severity, zones: [] });

test('shows only the severe concerns when there are any', () => {
  const got = highestSeverityOnly([c('wrinkles', 'mild'), c('dryness', 'severe'), c('oiliness', 'moderate'), c('texture', 'severe')]);
  assert.deepEqual(got.map((x) => x.type), ['dryness', 'texture']);
});

test('shows the moderate concerns when none is severe', () => {
  const got = highestSeverityOnly([c('wrinkles', 'mild'), c('oiliness', 'moderate'), c('dryness', 'mild')]);
  assert.deepEqual(got.map((x) => x.type), ['oiliness']);
});

test('shows the mild concerns when none is severe or moderate', () => {
  const got = highestSeverityOnly([c('wrinkles', 'mild'), c('dryness', 'mild')]);
  assert.deepEqual(got.map((x) => x.type), ['wrinkles', 'dryness']);
});

test('no concerns stays empty', () => {
  assert.deepEqual(highestSeverityOnly([]), []);
});
