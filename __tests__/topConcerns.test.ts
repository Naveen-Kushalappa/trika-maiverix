import { test } from 'node:test';
import assert from 'node:assert/strict';
import { concernsFromFindings, rankConcerns, topConcerns, type SkinFindings } from '../lib/topConcerns.ts';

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
