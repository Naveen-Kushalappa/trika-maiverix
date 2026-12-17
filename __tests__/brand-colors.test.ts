import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const readSrc = (path: string) =>
  readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('app/report/page.tsx has no raw severity/skin-analysis colors (FR1.1, FR1.2, FR1.3)', async () => {
  const src = await readSrc('app/report/page.tsx');
  assert.doesNotMatch(src, /red-100/);
  assert.doesNotMatch(src, /yellow-100/);
  assert.doesNotMatch(src, /gray-100/);
  assert.doesNotMatch(src, /purple-100/);
  assert.doesNotMatch(src, /zinc-/);
});

test('app/_components/ContentPage.tsx has no raw zinc or black text colors (FR2.1)', async () => {
  const src = await readSrc('app/_components/ContentPage.tsx');
  assert.doesNotMatch(src, /zinc-/);
  assert.doesNotMatch(src, /text-black/);
});

test('app/_components/Copyright.tsx has no raw zinc colors (FR2.1)', async () => {
  const src = await readSrc('app/_components/Copyright.tsx');
  assert.doesNotMatch(src, /zinc-/);
});

test('app/_components/SiteFooter.tsx has no raw zinc colors (FR2.1)', async () => {
  const src = await readSrc('app/_components/SiteFooter.tsx');
  assert.doesNotMatch(src, /zinc-/);
});

test('app/_components/SiteHeader.tsx has no raw zinc colors (FR2.1)', async () => {
  const src = await readSrc('app/_components/SiteHeader.tsx');
  assert.doesNotMatch(src, /zinc-/);
});

test('app/privacy/page.tsx has no raw zinc colors (FR2.1)', async () => {
  const src = await readSrc('app/privacy/page.tsx');
  assert.doesNotMatch(src, /zinc-/);
});

test('app/upload/page.tsx has no raw zinc colors (FR2.2)', async () => {
  const src = await readSrc('app/upload/page.tsx');
  assert.doesNotMatch(src, /zinc-/);
});

test('app/report/page.tsx uses the brand/accent severity tokens for the skin-analysis pills (FR1.2)', async () => {
  const src = await readSrc('app/report/page.tsx');
  assert.match(src, /bg-brand-soft/);
  assert.match(src, /bg-accent-soft/);
});
