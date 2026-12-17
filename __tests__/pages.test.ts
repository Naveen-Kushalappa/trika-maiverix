import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PAGES } from '../lib/pages.ts';
import { CONSENT_NOTICE } from '../lib/consent.ts';
import { DISCLAIMER } from '../lib/site.ts';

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

test('About Us shows the supplied copy', () => {
  assert.equal(PAGES.about.title, 'About Us');
  assert.deepEqual(PAGES.about.sections, [
    {
      heading: 'Know your skin before you buy for it',
      body: [
        'DailyFace helps you understand your skin in about a minute. Upload a clear photo of your face, and we give you a plain-language read on your skin type and any visible concerns. You can then choose skincare products with more confidence and less guesswork.',
        'DailyFace is built by Trika Technologies.',
      ],
    },
    {
      heading: 'Why we built DailyFace',
      body: [
        'Most people pick skincare by trial and error. They buy a product, wait weeks, and often find it was wrong for their skin. Professional skin consultations help, but they are not always easy to reach or afford. We wanted to give everyone a quick, free first step.',
      ],
    },
    {
      heading: 'What we believe',
      list: 'bullets',
      body: [
        'Privacy first. Your photo is used for one analysis and then discarded. We do not store it, share it publicly or with other users, or use it to train AI models.',
        'Honest guidance. Daily Face only gives cosmetic guidance, not medical diagnosis. We say this clearly, every time.',
        'Plain language. Your report should make sense without a dictionary.',
        'Free to use. No payment and no sign-up needed to get your result.',
      ],
      link: { text: 'Privacy first', href: '/privacy' },
    },
    {
      heading: 'How it works',
      list: 'numbers',
      body: [
        'Read how your photo is used and agree.',
        'Follow a few quick tips on lighting and framing.',
        'Take a photo or upload one from your device.',
        'Read your skin report.',
      ],
    },
    {
      heading: 'Contact us',
      body: [
        'Questions, feedback or partnership ideas? Write to us at support@dailyface.com.'
      ],
      link: { text: 'support@dailyface.com', href: 'mailto:support@dailyface.com' },
    },
  ]);
});

test('every section link has its words in the text, and ContentPage renders it', () => {
  for (const [key, page] of Object.entries(PAGES)) {
    for (const { body, link } of page.sections) {
      if (link) assert.ok(body.some((t) => t.includes(link.text)), `${key}: "${link.text}"`);
    }
  }
  const src = readFileSync(new URL('../app/_components/ContentPage.tsx', import.meta.url), 'utf8');
  assert.match(src, /<Link\s[^>]*href=\{link\.href\}/);
});

test('About Us shows only the supplied contact address, and no old draft text', () => {
  const text = allText('about');
  assert.deepEqual(text.match(/\S+@\S+\w/g), ['support@dailyface.com']);
  assert.doesNotMatch(text, /\d{3}/);
  assert.doesNotMatch(text, /Contact details will be added/);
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
