import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PAGES } from '../lib/pages.ts';
import { CONSENT_NOTICE } from '../lib/consent.ts';
import { COPYRIGHT_OWNER, DISCLAIMER } from '../lib/site.ts';

const allText = (key: keyof typeof PAGES) => {
  const p = PAGES[key];
  return [p.title, p.intro, ...p.sections.flatMap((s) => [s.heading, ...s.body])].join('\n');
};

const readRoute = (name: string) =>
  readFileSync(new URL(`../app/${name}/page.tsx`, import.meta.url), 'utf8');

test('every page has a title and at least one section (FR3)', () => {
  for (const [key, page] of Object.entries(PAGES)) {
    assert.ok(page.title.length > 0, `${key} title`);
    assert.ok(page.sections.length > 0, `${key} sections`);
  }
});

test('FAQ covers the five questions (FR3.1)', () => {
  const headings = PAGES.faq.sections.map((s) => s.heading.toLowerCase());
  assert.equal(headings.length, 5);
  for (const word of ['what does dailyface do', 'stored', 'medical advice', 'accurate', 'consent']) {
    assert.ok(headings.some((h) => h.includes(word)), `FAQ missing "${word}"`);
  }
});

test('About Us names the maker and invents no contact details (FR3.2)', () => {
  const text = allText('about');
  assert.ok(text.includes('DailyFace by Trika Technologies'));
  assert.equal(COPYRIGHT_OWNER, 'DailyFace by Trika Technologies');
  assert.doesNotMatch(text, /@/);
  assert.doesNotMatch(text, /\d{3}/);
});

test('Terms says it is a draft pending legal review (FR3.3)', () => {
  assert.match(allText('terms'), /draft pending legal review/i);
});

test('Disclaimer has the exact sentence and the accuracy line (FR3.4)', () => {
  const text = allText('disclaimer');
  assert.ok(text.includes(DISCLAIMER));
  assert.match(text, /AI-generated/);
  assert.match(text, /100% accurate/);
});

test('Privacy contains every consent notice line (FR3.5)', () => {
  const text = allText('privacy');
  for (const line of CONSENT_NOTICE) {
    assert.ok(text.includes(line), `Privacy missing: ${line}`);
  }
});

test('each route file has a "| DailyFace" title and renders ContentPage (FR3)', () => {
  for (const name of ['faq', 'about', 'terms', 'disclaimer', 'privacy']) {
    const src = readRoute(name);
    assert.match(src, /export const metadata/, `${name} metadata`);
    assert.match(src, /title: '[^']+ \| DailyFace'/, `${name} title`);
    assert.match(src, /<ContentPage/, `${name} ContentPage`);
  }
});

test('Privacy route is a server page that links to /consent and never clears consent (FR3.5)', () => {
  const src = readRoute('privacy');
  assert.doesNotMatch(src, /['"]use client['"]/);
  assert.doesNotMatch(src, /clearConsent/);
  assert.match(src, /import Link from 'next\/link'/);
  assert.match(src, /<Link\s[^>]*href="\/consent"/);
});
