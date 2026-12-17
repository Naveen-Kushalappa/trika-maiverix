import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  CARD_CLASS,
  CARD_MAIN_CLASS,
  CONTAINER_CLASS,
  PAGE_MAIN_CLASS,
} from '../lib/site.ts';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const tokens = (cls: string) => cls.split(/\s+/).filter(Boolean);

/** Largest number for a spacing prefix (e.g. `py-`), split into base and `sm:` values. */
function spacing(cls: string, prefix: string) {
  let base = 0;
  let sm = 0;
  for (const t of tokens(cls)) {
    const m = t.match(new RegExp(`^(sm:)?${prefix}-(\\d+)$`));
    if (!m) continue;
    const n = Number(m[2]);
    if (m[1]) sm = Math.max(sm, n);
    else base = Math.max(base, n);
  }
  return { base, sm };
}

test('container has 16px side padding and max-w-5xl; the card pages are wider, max-w-7xl (FR2.3, FR3.1)', () => {
  const t = tokens(CONTAINER_CLASS);
  assert.ok(t.includes('px-4'));
  assert.ok(t.includes('max-w-5xl'));
  assert.ok(t.includes('mx-auto'));
  assert.ok(!t.some((x) => /^(sm:)?px-(?!4$)\d+$/.test(x)), 'no other px-* value');
  // Plain pages stay at 5xl; the report and recommendations pages use the wider 7xl.
  assert.ok(tokens(PAGE_MAIN_CLASS).includes('px-4') && tokens(PAGE_MAIN_CLASS).includes('max-w-5xl'));
  assert.ok(tokens(CARD_MAIN_CLASS).includes('px-4') && tokens(CARD_MAIN_CLASS).includes('max-w-7xl'));
});

test('page and card main classes keep vertical padding within 4 / sm:6 and have no flex-1 (FR2.1, FR2.4, FR3.3)', () => {
  for (const cls of [PAGE_MAIN_CLASS, CARD_MAIN_CLASS]) {
    const py = spacing(cls, 'py');
    assert.ok(py.base > 0 && py.base <= 4, `py base ${py.base}`);
    assert.ok(py.sm > 0 && py.sm <= 6, `py sm ${py.sm}`);
    assert.ok(!tokens(cls).includes('flex-1'));
    assert.ok(!/px-16/.test(cls));
  }
});

test('page main gaps are at most 4 below 640px and 6 from sm: (FR2.2)', () => {
  const gap = spacing(PAGE_MAIN_CLASS, 'gap');
  assert.ok(gap.base > 0 && gap.base <= 4, `gap base ${gap.base}`);
  assert.ok(gap.sm > 0 && gap.sm <= 6, `gap sm ${gap.sm}`);
});

test('card class uses space-y-4 and max-w-lg (FR2.4)', () => {
  const t = tokens(CARD_CLASS);
  assert.ok(t.includes('space-y-4'));
  assert.ok(t.includes('max-w-lg'));
  assert.ok(spacing(CARD_CLASS, 'space-y').base <= 4);
});

const APP_PAGES = [
  'app/consent/page.tsx',
  'app/upload/guide/page.tsx',
  'app/upload/page.tsx',
  'app/report/page.tsx',
];
const ALL_PAGES = ['app/page.tsx', 'app/_components/ContentPage.tsx', ...APP_PAGES];

test('pages drop the old centring, grey background and large padding classes (FR1, FR2.1, FR3.2, FR3.3)', () => {
  const banned = [/justify-center items-center/, /\bbg-zinc-50 font-sans/, /sm:px-16/, /\bpy-12\b/, /\bpy-16\b/, /space-y-6/, /space-y-8/];
  for (const file of ALL_PAGES) {
    const text = read(file);
    for (const re of banned) assert.ok(!re.test(text), `${file} still matches ${re}`);
    for (const m of text.matchAll(/<main[^>]*>/g)) {
      assert.ok(!/flex-1|justify-center|items-center|bg-white|bg-zinc-50/.test(m[0]), `${file}: ${m[0]}`);
    }
    assert.ok(!/<div className="flex flex-1/.test(text), `${file} has a flex-1 outer div`);
  }
  assert.ok(!/justify-center/.test(read('app/_components/ContentPage.tsx')));
});

test('every page main uses the shared page or card class (FR3.1)', () => {
  assert.match(read('app/page.tsx'), /<main className=\{`\$\{PAGE_MAIN_CLASS\}/);
  assert.match(read('app/_components/ContentPage.tsx'), /className=\{`\$\{PAGE_MAIN_CLASS\}/);
  for (const file of APP_PAGES) {
    const text = read(file);
    assert.ok(text.includes('<main className={CARD_MAIN_CLASS}>'), `${file} main`);
    assert.ok(text.includes('CARD_MAIN_CLASS') && text.includes("from '@/lib/site'"));
  }
  for (const file of ['app/consent/page.tsx', 'app/upload/guide/page.tsx', 'app/upload/page.tsx', 'app/report/page.tsx']) {
    assert.ok(read(file).includes('<div className={CARD_CLASS}>'), `${file} card`);
  }
  assert.equal((read('app/report/page.tsx').match(/<main className=\{CARD_MAIN_CLASS\}>/g) ?? []).length, 2);
});

test('only the layout wrapper has flex-1, and header and footer use the container (FR1.1, FR3.1)', () => {
  const layout = read('app/layout.tsx');
  assert.equal((layout.match(/flex-1/g) ?? []).length, 1);
  assert.ok(layout.includes('<SiteHeader') && layout.includes('<SiteFooter'));
  assert.ok(read('app/_components/SiteHeader.tsx').includes('${CONTAINER_CLASS}'));
  assert.ok(read('app/_components/SiteFooter.tsx').includes('${CONTAINER_CLASS}'));
});

test('footer typo is fixed and links are at least 44px high on small screens (FR4.3, FR5.2)', () => {
  const footer = read('app/_components/SiteFooter.tsx');
  assert.ok(!/flex  flex-col/.test(footer));
  assert.ok(!/ {2,}\S*flex/.test(footer.replace(/^\s+/gm, '')));
  assert.ok(footer.includes('min-h-11'));
  assert.ok(footer.includes('sm:min-h-0'));
});

test('step icon badge is 48px on small screens and 64px from sm: (FR4.4)', () => {
  const steps = read('app/_components/HowItWorks.tsx');
  assert.ok(steps.includes('h-12 w-12'));
  assert.ok(steps.includes('sm:h-16 sm:w-16'));
  assert.ok(steps.includes('grid-cols-1') && steps.includes('lg:grid-cols-4'));
  const icon = read('app/_components/StepIcon.tsx');
  assert.ok(icon.includes('aria-hidden="true"') && icon.includes('<svg'));
});

test('header button is inline-flex so its padding counts towards the header height (FR4.2)', () => {
  const header = read('app/_components/SiteHeader.tsx');
  assert.match(header, /`inline-flex items-center rounded-lg [^`]*py-2/);
});

test('step cards stay inside the shared page width so edges line up with the header and footer (FR3.1)', () => {
  const steps = read('app/_components/HowItWorks.tsx');
  assert.ok(!/lg:w-|self-center|-mx-|max-w-/.test(steps));
});
