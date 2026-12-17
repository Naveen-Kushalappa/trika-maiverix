import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clearAnalysis, LOCAL_ANALYSIS_KEYS, SESSION_ANALYSIS_KEYS } from '../lib/startOver.ts';

/** A Map-backed stand-in for sessionStorage / localStorage. */
function fakeStorage(entries: Record<string, string>) {
  const map = new Map(Object.entries(entries));
  return { map, removeItem: (key: string) => void map.delete(key) };
}

test('analysing again removes the last analysis from both storages', () => {
  const session = fakeStorage({
    df_analysis: '{}', df_skin_analysis: '{}', df_skin_landmarks: '[]', df_edits: '{}', df_consent: '{}',
  });
  const local = fakeStorage({ df_skin_image: 'data:image/jpeg;base64,xyz' });
  clearAnalysis(session, local);
  assert.equal(session.map.size, 0);
  assert.equal(local.map.size, 0);
});

test('other values the site keeps are left alone', () => {
  const session = fakeStorage({ df_analysis: '{}', other: 'keep' });
  const local = fakeStorage({ df_skin_image: 'x', theme: 'dark' });
  clearAnalysis(session, local);
  assert.deepEqual([...session.map.keys()], ['other']);
  assert.deepEqual([...local.map.keys()], ['theme']);
});

test('every key the upload and report pages store is cleared', () => {
  for (const key of ['df_analysis', 'df_skin_analysis', 'df_skin_landmarks', 'df_edits', 'df_consent']) {
    assert.ok(SESSION_ANALYSIS_KEYS.includes(key), key);
  }
  assert.ok(LOCAL_ANALYSIS_KEYS.includes('df_skin_image'));
});

test('unreachable storage is skipped without an error', () => {
  const throwing = { removeItem: () => { throw new Error('blocked'); } };
  const local = fakeStorage({ df_skin_image: 'x' });
  assert.doesNotThrow(() => clearAnalysis(throwing, local));
  assert.doesNotThrow(() => clearAnalysis(null, null));
  assert.equal(local.map.size, 0);
});
