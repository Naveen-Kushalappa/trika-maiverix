import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../app/consent/page.tsx', import.meta.url), 'utf8');

test('consent page declares all three checkboxes (FR3)', () => {
  assert.match(src, /data-testid="consent-checkbox-age"/);
  assert.match(src, /data-testid="consent-checkbox-own-photo"/);
  assert.match(src, /data-testid="consent-checkbox-process"/);
});

test('Continue is disabled unless all three checkboxes are agreed (FR3)', () => {
  assert.match(src, /disabled=\{!agreedAge \|\| !agreedOwnPhoto \|\| !agreedProcess\}/);
  assert.match(src, /if \(!agreedAge \|\| !agreedOwnPhoto \|\| !agreedProcess\) return;/);
});

test('consent-notice list is still present (FR3)', () => {
  assert.match(src, /data-testid="consent-notice"/);
});

test('page has no opt-in, save-my-photo, withdraw or revoke wording (NFR2)', () => {
  assert.doesNotMatch(src, /opt[- ]?in|save my photo|withdraw|revoke/i);
});
