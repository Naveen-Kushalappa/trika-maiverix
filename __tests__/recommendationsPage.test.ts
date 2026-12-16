import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PRODUCT_STEPS } from '../lib/catalogue.ts';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const FILES = [
  'app/recommendations/page.tsx',
  'app/_components/ProductCard.tsx',
  'app/_components/BudgetSelector.tsx',
  'app/_components/ProductImage.tsx',
];

test('the recommendations page uses only named brand colours and no inline style (FR3.1)', () => {
  const banned = [
    /[a-z]-(?:zinc|red|gray|black|white)\b/, // bg-zinc-100, dark:text-red-400, border-black/5
    /#[0-9a-f]{3,8}\b/i,
    /\bstyle=/,
  ];
  for (const file of FILES) {
    const text = read(file);
    for (const re of banned) {
      assert.equal(text.match(re)?.[0], undefined, `${file} matches ${re}`);
    }
  }
});

test('ProductImage has a different hidden drawing per step and falls back when a photo fails (FR1.1, FR1.3, FR1.4)', () => {
  const text = read('app/_components/ProductImage.tsx');

  const block = text.match(/const DRAWINGS[^=]*= \{\n([\s\S]*?)\n\};/)?.[1] ?? '';
  const drawings = new Map(
    [...block.matchAll(/^ {2}(\w+): \(\n([\s\S]*?)\n {2}\),$/gm)].map((m) => [m[1], m[2]]),
  );
  for (const step of PRODUCT_STEPS) {
    assert.match(drawings.get(step) ?? '', /<(?:path|rect) /, `no drawing for ${step}`);
  }
  assert.equal(new Set(drawings.values()).size, PRODUCT_STEPS.length, 'each step has its own drawing');
  assert.ok(!/<text\b/.test(block), 'drawings carry no text');

  const hidden = /<svg[^>]*aria-hidden="true"[^>]*>\s*\{DRAWINGS\[product\.step\]\}/;
  assert.match(text, hidden, 'the drawing is hidden from screen readers');

  // The photo shows only until it fails; onError records the path, and the drawing is what is left.
  assert.match(text, /if \(src && src !== failedSrc\)/, 'a failed photo is not shown again');
  assert.match(text, /onError=\{\(\) => setFailedSrc\(src\)\}/, 'onError records the failed photo');
});
