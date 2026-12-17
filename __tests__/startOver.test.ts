import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clearAnalysis, LOCAL_ANALYSIS_KEYS, PHOTO_KEY, SESSION_ANALYSIS_KEYS } from '../lib/startOver.ts';

/** A Map-backed stand-in for sessionStorage / localStorage. */
function fakeStorage(entries: Record<string, string>) {
  const map = new Map(Object.entries(entries));
  return { map, removeItem: (key: string) => void map.delete(key) };
}

test('analysing a new photo removes the previous results, edits and photo', () => {
  const session = fakeStorage({
    df_analysis: '{}', df_skin_analysis: '{}', df_skin_landmarks: '[]', df_edits: '{}', [PHOTO_KEY]: 'data:image/jpeg;base64,xyz',
  });
  const local = fakeStorage({ [PHOTO_KEY]: 'data:image/jpeg;base64,old' });
  clearAnalysis(session, local);
  assert.equal(session.map.size, 0);
  assert.equal(local.map.size, 0);
});

test('consent is kept: the upload flow still needs it and clears it itself', () => {
  const session = fakeStorage({ df_consent: '{}', df_analysis: '{}' });
  clearAnalysis(session, null);
  assert.deepEqual([...session.map.keys()], ['df_consent']);
});

test('other values the site keeps are left alone', () => {
  const session = fakeStorage({ df_analysis: '{}', other: 'keep' });
  const local = fakeStorage({ [PHOTO_KEY]: 'x', theme: 'dark' });
  clearAnalysis(session, local);
  assert.deepEqual([...session.map.keys()], ['other']);
  assert.deepEqual([...local.map.keys()], ['theme']);
});

test('the photo lives in sessionStorage; an old localStorage copy is removed too', () => {
  assert.ok(SESSION_ANALYSIS_KEYS.includes(PHOTO_KEY));
  assert.ok(LOCAL_ANALYSIS_KEYS.includes(PHOTO_KEY));
});

test('unreachable storage is skipped without an error', () => {
  const throwing = { removeItem: () => { throw new Error('blocked'); } };
  const local = fakeStorage({ [PHOTO_KEY]: 'x' });
  assert.doesNotThrow(() => clearAnalysis(throwing, local));
  assert.doesNotThrow(() => clearAnalysis(null, null));
  assert.equal(local.map.size, 0);
});
