import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clearAnalysis, PHOTO_KEY, SESSION_ANALYSIS_KEYS } from '../lib/startOver.ts';

/** A Map-backed stand-in for sessionStorage. */
function fakeStorage(entries: Record<string, string>) {
  const map = new Map(Object.entries(entries));
  return { map, removeItem: (key: string) => void map.delete(key) };
}

test('analysing a new photo removes the previous results, edits and photo', () => {
  const session = fakeStorage({
    df_analysis: '{}', df_skin_analysis: '{}', df_skin_landmarks: '[]', df_edits: '{}', [PHOTO_KEY]: 'data:image/jpeg;base64,xyz',
  });
  clearAnalysis(session);
  assert.equal(session.map.size, 0);
});

test('consent is kept: the upload flow still needs it and clears it itself', () => {
  const session = fakeStorage({ df_consent: '{}', df_analysis: '{}' });
  clearAnalysis(session);
  assert.deepEqual([...session.map.keys()], ['df_consent']);
});

test('other values the site keeps are left alone', () => {
  const session = fakeStorage({ df_analysis: '{}', other: 'keep' });
  clearAnalysis(session);
  assert.deepEqual([...session.map.keys()], ['other']);
});

test('the photo is one of the cleared keys', () => {
  assert.ok(SESSION_ANALYSIS_KEYS.includes(PHOTO_KEY));
});

test('unreachable storage is skipped without an error', () => {
  const throwing = { removeItem: () => { throw new Error('blocked'); } };
  assert.doesNotThrow(() => clearAnalysis(throwing));
  assert.doesNotThrow(() => clearAnalysis(null));
});
