import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const consentSource = readFileSync(new URL('../app/consent/page.tsx', import.meta.url), 'utf8');
const headerSource = readFileSync(
  new URL('../app/_components/SiteHeader.tsx', import.meta.url),
  'utf8'
);

test('all three consent checkboxes use the brand accent color, not the browser default', () => {
  const matches = consentSource.match(/accent-brand/g) ?? [];
  assert.equal(matches.length, 3);
});

test('each consent checkbox testid is paired with accent-brand on the same input', () => {
  for (const testid of [
    'consent-checkbox-age',
    'consent-checkbox-own-photo',
    'consent-checkbox-process',
  ]) {
    const inputBlockMatch = consentSource
      .split('<input')
      .find((block) => block.includes(testid));
    assert.ok(inputBlockMatch, `no <input> block found for ${testid}`);
    assert.match(inputBlockMatch!, /accent-brand/);
  }
});

test('header logo is rendered larger than the previous h-8, with aspect ratio preserved', () => {
  assert.match(headerSource, /src="\/logo-navbar\.png"[\s\S]*?className="h-10 w-auto"/);
  assert.doesNotMatch(headerSource, /className="h-8 w-auto"/);
});
