import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CONSENT_KEY,
  CONSENT_NOTICE,
  NOTICE_VERSION,
  clearConsent,
  giveConsent,
  hasConsent,
  type ConsentStorage,
} from '../lib/consent.ts';

function memoryStorage(): ConsentStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k)! : null),
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

const NOW = new Date('2026-12-15T10:00:00Z');

test('giving consent makes hasConsent true (FR2.1)', () => {
  const s = memoryStorage();
  giveConsent(s, NOW);
  assert.equal(hasConsent(s), true);
});

test('hasConsent is false on empty storage (FR3.1)', () => {
  assert.equal(hasConsent(memoryStorage()), false);
});

test('hasConsent is false for malformed stored JSON', () => {
  const s = memoryStorage();
  s.setItem(CONSENT_KEY, '{not json');
  assert.equal(hasConsent(s), false);
});

test('hasConsent is false for an older notice version', () => {
  const s = memoryStorage();
  s.setItem(CONSENT_KEY, JSON.stringify({ version: 'v0', at: NOW.toISOString() }));
  assert.equal(hasConsent(s), false);
});

test('clearConsent removes consent (FR2.2)', () => {
  const s = memoryStorage();
  giveConsent(s, NOW);
  clearConsent(s);
  assert.equal(hasConsent(s), false);
});

test('stored entry has a time and a notice version (FR2.3)', () => {
  const s = memoryStorage();
  giveConsent(s, NOW);
  const entry = JSON.parse(s.getItem(CONSENT_KEY)!);
  assert.equal(entry.version, NOTICE_VERSION);
  assert.equal(entry.at, NOW.toISOString());
});

test('notice says analysis only, not stored, not medical advice (FR1.2)', () => {
  const text = CONSENT_NOTICE.join(' ').toLowerCase();
  assert.match(text, /only to analyse/);
  assert.match(text, /not stored/);
  assert.match(text, /not medical advice/);
});

test('notice says no sharing, no AI training, and results may be inaccurate (FR1.2)', () => {
  const text = CONSENT_NOTICE.join(' ').toLowerCase();
  assert.match(text, /never shared publicly or with other users/);
  assert.match(text, /never used to train ai models/);
  assert.match(text, /may not always be 100% accurate/);
});

test('notice has no storage opt-in and no withdraw wording (FR1.5, FR1.6)', () => {
  const text = CONSENT_NOTICE.join(' ').toLowerCase();
  assert.doesNotMatch(text, /opt[- ]?in|save my photo|withdraw|revoke/);
});

test('giving consent leaves other keys alone (NFR1)', () => {
  const s = memoryStorage();
  s.setItem('df_analysis', '{"x":1}');
  giveConsent(s, NOW);
  assert.equal(s.getItem('df_analysis'), '{"x":1}');
});
