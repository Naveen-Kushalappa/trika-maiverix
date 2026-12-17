import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import {
  APP_DESCRIPTION,
  APP_NAME,
  DISCLAIMER,
  FOOTER_LINKS,
  HOW_IT_WORKS_STEPS,
  NAV_LINKS,
  copyrightLine,
} from '../lib/site.ts';

const pairs = (links: readonly { label: string; href: string }[]) =>
  links.map((l) => [l.label, l.href]);

test('header links are in order with the right targets, no Home or How it works (FR1.1, FR1.2)', () => {
  assert.deepEqual(pairs(NAV_LINKS), [
    ['About Us', '/about'],
    ['Privacy', '/privacy'],
    ['Get started', '/consent'],
  ]);
  const labels = NAV_LINKS.map((l) => l.label);
  assert.ok(!labels.includes('Home'));
  assert.ok(!labels.includes('How it works'));
  assert.deepEqual(
    NAV_LINKS.filter((l) => l.button).map((l) => l.label),
    ['Get started'],
  );
});

test('footer links are in the requested order (FR2.1)', () => {
  assert.deepEqual(pairs(FOOTER_LINKS), [
    ['FAQ', '/faq'],
    ['Privacy', '/privacy'],
    ['About Us', '/about'],
    ['Terms & Conditions', '/terms'],
    ['Disclaimer', '/disclaimer'],
    ['Get Started', '/consent'],
  ]);
});

test('every link target is an existing route (FR3.6)', () => {
  for (const l of [...NAV_LINKS, ...FOOTER_LINKS]) {
    const path = l.href.replace(/^\//, '');
    const file = path === '' ? 'app/page.tsx' : `app/${path}/page.tsx`;
    assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), `${l.href} needs ${file}`);
  }
});

test('copyrightLine gives the exact line (FR3.1)', () => {
  assert.equal(
    copyrightLine(2026),
    '© 2026 DailyFace by Trika Technologies. All rights reserved.',
  );
});

test('disclaimer text is the cosmetic-guidance line (FR3.2)', () => {
  assert.equal(DISCLAIMER, 'Daily Face only gives cosmetic guidance, not medical diagnosis.');
});

test('app name is DailyFace and description is not the starter text (FR5.1)', () => {
  assert.equal(APP_NAME, 'DailyFace');
  assert.ok(APP_DESCRIPTION.length > 0);
  assert.doesNotMatch(APP_DESCRIPTION, /create next app/i);
});

test('every link target is an internal path (FR2.3, FR3.3)', () => {
  for (const l of [...NAV_LINKS, ...FOOTER_LINKS]) {
    assert.ok(l.href.startsWith('/'), `${l.href} must start with /`);
    assert.ok(!l.href.startsWith('//'), `${l.href} must not be protocol-relative`);
  }
});

test('homepage has no starter content and keeps the Get started link (FR4.2, FR4.4)', () => {
  const src = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /next\.svg|vercel|Deploy Now|Documentation|Templates|edit the/);
  assert.match(src, /btn-get-started/);
  assert.match(src, /href="\/consent"/);
});

test('homepage shows the steps as numbered cards and keeps the anchor (FR4.1, FR4.4)', () => {
  const page = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /<HowItWorks/);
  assert.match(page, /btn-get-started/);
  const src = readFileSync(new URL('../app/_components/HowItWorks.tsx', import.meta.url), 'utf8');
  assert.match(src, /id="how-it-works"/);
  assert.match(src, /<StepIcon/);
  assert.match(src, /bg-brand-soft/);
});

test('there are four steps, each with a title and a description', () => {
  assert.equal(HOW_IT_WORKS_STEPS.length, 4);
  for (const step of HOW_IT_WORKS_STEPS) {
    assert.ok(step.title.length > 0 && step.text.length > 0);
  }
});

test('brand colours used by the cards are defined in the Tailwind theme', () => {
  const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
  assert.match(css, /--color-brand: var\(--brand\)/);
  assert.match(css, /--color-brand-soft: var\(--brand-soft\)/);
});

test('StepIcon is inline SVG, hidden from screen readers, no image file (FR4.2, FR4.3)', () => {
  const src = readFileSync(new URL('../app/_components/StepIcon.tsx', import.meta.url), 'utf8');
  assert.match(src, /<svg/);
  assert.match(src, /aria-hidden="true"/);
  assert.doesNotMatch(src, /<img|next\/image/);
});

test('layout renders the header and the footer (FR1.1)', () => {
  const src = readFileSync(new URL('../app/layout.tsx', import.meta.url), 'utf8');
  assert.match(src, /<SiteHeader/);
  assert.match(src, /<SiteFooter/);
});

test('homepage hero shows the face-scan illustration as a decorative visual', () => {
  const src = readFileSync(new URL('../app/page.tsx', import.meta.url), 'utf8');
  assert.match(src, /<FaceScanIllustration/);
  assert.match(src, /data-testid="hero-face"/);
  const illustration = readFileSync(
    new URL('../app/_components/FaceScanIllustration.tsx', import.meta.url),
    'utf8'
  );
  assert.match(illustration, /aria-hidden="true"/);
});

test('footer links and text are centred', () => {
  const src = readFileSync(new URL('../app/_components/SiteFooter.tsx', import.meta.url), 'utf8');
  assert.match(src, /items-center [^`]*text-center/);
  assert.match(src, /flex-wrap justify-center/);
});
