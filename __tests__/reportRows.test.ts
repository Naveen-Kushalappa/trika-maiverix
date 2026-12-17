import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSkinRows, ROW_KEYS } from '../lib/reportRows.ts';
import type { BrowserFinding, BrowserSkinAnalysisLike } from '../lib/reportRows.ts';

const absent: BrowserFinding = { present: false, severity: 'mild', zones: [] };
const browser = (over: Partial<BrowserSkinAnalysisLike> = {}): BrowserSkinAnalysisLike => ({
  skin_color: 'medium',
  acne: absent,
  pores: absent,
  dark_spots: absent,
  redness: absent,
  swellness: absent,
  ...over,
});

const state = (rows: ReturnType<typeof buildSkinRows>, key: string) => rows.rows.find((r) => r.key === key)?.state;

test('every row is always present, in the same order', () => {
  assert.deepEqual(buildSkinRows(null, null).rows.map((r) => r.key), [...ROW_KEYS]);
});

test('an AI concern fills its row, with the worst severity and the zones merged', () => {
  const rows = buildSkinRows(
    [
      { type: 'dark_spots', severity: 'mild', zones: ['left_cheek'] },
      { type: 'pigmentation', severity: 'moderate', zones: ['left_cheek', 'chin'] },
    ],
    null,
  );
  assert.deepEqual(state(rows, 'dark_spots'), { kind: 'found', severity: 'moderate', zones: ['left_cheek', 'chin'], source: 'ai' });
  assert.deepEqual(state(rows, 'pores'), { kind: 'none' });
});

test('a concern the AI can report but did not find reads none, even when the browser found it', () => {
  const rows = buildSkinRows([], browser({ acne: { present: true, severity: 'severe', zones: ['chin'] } }));
  assert.deepEqual(state(rows, 'acne'), { kind: 'none' });
});

test('skin colour and swellness come from the browser analysis when the AI result exists', () => {
  const rows = buildSkinRows(
    [],
    browser({ skin_color: 'tan', swellness: { present: true, severity: 'mild', zones: ['under_eyes'] } }),
  );
  assert.equal(rows.skinColor, 'tan');
  assert.deepEqual(state(rows, 'swellness'), { kind: 'found', severity: 'mild', zones: ['under_eyes'], source: 'browser' });
});

test('swellness reads none when the browser found none, and is unknown when it did not run', () => {
  assert.deepEqual(state(buildSkinRows([], browser()), 'swellness'), { kind: 'none' });
  const noBrowser = buildSkinRows([], null);
  assert.deepEqual(state(noBrowser, 'swellness'), { kind: 'unknown' });
  assert.equal(noBrowser.skinColor, null);
});

test('with no AI result every row comes from the browser analysis', () => {
  const rows = buildSkinRows(
    null,
    browser({ acne: { present: true, severity: 'severe', zones: ['chin'] }, redness: absent }),
  );
  assert.deepEqual(state(rows, 'acne'), { kind: 'found', severity: 'severe', zones: ['chin'], source: 'browser' });
  assert.deepEqual(state(rows, 'redness'), { kind: 'none' });
  assert.deepEqual(state(buildSkinRows(null, null), 'acne'), { kind: 'unknown' });
});
