import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('header sticks above hero content with z-20, not the old z-10 (FR1)', () => {
  const src = readFileSync(new URL('../app/_components/SiteHeader.tsx', import.meta.url), 'utf8');
  assert.match(src, /<header[^>]*z-20/);
  assert.doesNotMatch(src, /<header[^>]*z-10/);
});

test('globals.css has no dark-mode override, DailyFace is light-mode only (FR2, NFR1)', () => {
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /prefers-color-scheme:\s*dark/);
});
