import { test } from 'node:test';
import assert from 'node:assert/strict';
import { browserToAnalysis, chooseAnalysisPath, type BrowserSkin } from '../lib/browserAnalysis.ts';
import { cleanRecommendBody } from '../lib/recommendInput.ts';

const none = { present: false, severity: 'mild' as const, zones: [] };
const base: BrowserSkin = { skin_type: 'combination', acne: none, pores: none, dark_spots: none, redness: none, confidence: 'medium' };

test('a clean browser result gives no concerns and passes the recommend validator', () => {
  const a = browserToAnalysis(base);
  assert.ok(a);
  assert.deepEqual(a.concerns, []);
  assert.deepEqual(a.sensitivity_flags, ['none']);
  assert.equal(cleanRecommendBody({ analysis: a }).ok, true);
});

test('present findings map to section 8 concern types; unknown zones are dropped', () => {
  const a = browserToAnalysis({
    ...base,
    pores: { present: true, severity: 'moderate', zones: ['nose', 'lips'] },
    redness: { present: true, severity: 'mild', zones: ['left_cheek'] },
  });
  assert.deepEqual(a?.concerns.map((c) => c.type), ['enlarged_pores', 'redness']);
  assert.deepEqual(a?.concerns[0].zones, ['nose']);
  assert.deepEqual(a?.sensitivity_flags, ['redness']);
});

test('severe acne sets the referral flag; bad input gives null', () => {
  assert.equal(browserToAnalysis({ ...base, acne: { present: true, severity: 'severe', zones: ['chin'] } })?.referral_flag, true);
  assert.equal(browserToAnalysis(base)?.referral_flag, false);
  assert.equal(browserToAnalysis(null), null);
  assert.equal(browserToAnalysis({ ...base, skin_type: 'weird' }), null);
});

test('the vision model is skipped only for the browser flag with a usable browser result', () => {
  const a = chooseAnalysisPath('browser', base);
  assert.equal(a.path, 'browser');
  assert.equal(a.path === 'browser' && a.analysis.skin_type, 'combination');
});

test('every other case keeps the AI path: flag off, no browser result, unusable result', () => {
  assert.deepEqual(chooseAnalysisPath('ai', base), { path: 'ai' });
  assert.deepEqual(chooseAnalysisPath('browser', undefined), { path: 'ai' });
  assert.deepEqual(chooseAnalysisPath('browser', null), { path: 'ai' });
  assert.deepEqual(chooseAnalysisPath('browser', { ...base, skin_type: 'weird' }), { path: 'ai' });
});
