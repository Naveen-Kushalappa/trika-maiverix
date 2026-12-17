import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSkinRows, readReportSource, reportConcerns, ROW_KEYS } from '../lib/reportRows.ts';
import type { AiConcernLike, BrowserFinding, BrowserSkinAnalysisLike } from '../lib/reportRows.ts';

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

test('the report source flag only switches on the exact value browser', () => {
  assert.equal(readReportSource(undefined), 'ai');
  assert.equal(readReportSource(''), 'ai');
  assert.equal(readReportSource('ai'), 'ai');
  assert.equal(readReportSource('anything'), 'ai');
  assert.equal(readReportSource('browser'), 'browser');
  assert.equal(readReportSource(' Browser '), 'browser');
});

test('with source browser the browser analysis fills every row it can, and the AI fills the rest', () => {
  const b = browser({ acne: { present: true, severity: 'severe', zones: ['chin'] } });
  const ai: AiConcernLike[] = [
    { type: 'acne', severity: 'mild', zones: ['forehead'] },
    { type: 'redness', severity: 'moderate', zones: ['nose'] },
  ];
  const rows = buildSkinRows(ai, b, 'browser');
  // The browser said severe acne on the chin; the AI said mild on the forehead: the browser wins.
  assert.deepEqual(state(rows, 'acne'), { kind: 'found', severity: 'severe', zones: ['chin'], source: 'browser' });
  // The browser found no redness, so the row reads none even though the AI found some.
  assert.deepEqual(state(rows, 'redness'), { kind: 'none' });
  // With no browser analysis the AI fills what it can.
  const noBrowser = buildSkinRows(ai, null, 'browser');
  assert.deepEqual(state(noBrowser, 'redness'), { kind: 'found', severity: 'moderate', zones: ['nose'], source: 'ai' });
  assert.deepEqual(state(noBrowser, 'swellness'), { kind: 'unknown' });
});

test('the default source is ai, as before', () => {
  const b = browser({ acne: { present: true, severity: 'severe', zones: ['chin'] } });
  assert.deepEqual(state(buildSkinRows([], b), 'acne'), { kind: 'none' });
  assert.deepEqual(state(buildSkinRows([], b, 'ai'), 'acne'), { kind: 'none' });
});

const ai = (type: string, severity: 'mild' | 'moderate' | 'severe', zones: string[] = []) => ({ type, severity, zones });

test('Concerns shows the moderate row findings over a mild concern without a row', () => {
  const rows = buildSkinRows([ai('acne', 'moderate', ['right_cheek']), ai('dark_spots', 'moderate', ['left_cheek'])], null);
  const got = reportConcerns(rows.rows, [ai('dark_circles', 'mild', ['under_eyes'])]);
  assert.deepEqual(got, [ai('acne', 'moderate', ['right_cheek']), ai('dark_spots', 'moderate', ['left_cheek'])]);
});

test('Concerns shows a severe concern without a row over moderate row findings', () => {
  const rows = buildSkinRows([ai('acne', 'moderate', ['chin'])], null);
  const got = reportConcerns(rows.rows, [ai('dehydration', 'severe')]);
  assert.deepEqual(got.map((c) => c.type), ['dehydration']);
});

test('Concerns shows every mild finding when nothing is moderate or severe', () => {
  const rows = buildSkinRows([ai('redness', 'mild')], null);
  const got = reportConcerns(rows.rows, [ai('dark_circles', 'mild')]);
  assert.deepEqual(got.map((c) => c.type), ['redness', 'dark_circles']);
});

test('Concerns is empty when there are no findings', () => {
  assert.deepEqual(reportConcerns(buildSkinRows([], null).rows, []), []);
});
