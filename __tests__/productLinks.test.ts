import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { whereToBuyUrl } from '../lib/productLinks.ts';

const PREFIX = 'https://www.google.com/search?q=';

function query(url: string): string | null {
  return new URL(url).searchParams.get('q');
}

test('builds the exact search URL for a plain product', () => {
  const url = whereToBuyUrl({ brand: 'Cetaphil', name: 'Gentle Skin Cleanser' });
  assert.equal(url, 'https://www.google.com/search?q=Cetaphil+Gentle+Skin+Cleanser+buy');
});

test('encodes special characters so the query reads back the same', () => {
  const cases = [
    { brand: "L'Oréal", name: 'Vitamin C & E + "Glow" 100% #1 Sérum' },
    { brand: 'Dr. Sheth’s', name: 'Crème à la rose 50%' },
    { brand: 'Minimalist', name: 'Niacinamide 10% + Zinc' },
  ];
  for (const product of cases) {
    const url = whereToBuyUrl(product);
    assert.equal(query(url), `${product.brand} ${product.name} buy`);
    // A raw reserved character must not leak into the query string.
    const raw = url.slice(PREFIX.length);
    assert.doesNotMatch(raw, /[&#" ]/);
  }
});

test('collapses repeated and surrounding whitespace', () => {
  const url = whereToBuyUrl({ brand: '  Cetaphil ', name: ' Gentle   Skin \t Cleanser  ' });
  assert.equal(query(url), 'Cetaphil Gentle Skin Cleanser buy');
});

test('starts with the Google search address and has exactly one parameter', () => {
  const url = whereToBuyUrl({ brand: 'A', name: 'B' });
  assert.ok(url.startsWith(PREFIX));
  const parsed = new URL(url);
  assert.equal(parsed.origin, 'https://www.google.com');
  assert.equal(parsed.pathname, '/search');
  assert.deepEqual([...parsed.searchParams.keys()], ['q']);
});

test('gives the same URL for the same product every time', () => {
  const product = { brand: 'Cetaphil', name: 'Gentle Skin Cleanser' };
  assert.equal(whereToBuyUrl(product), whereToBuyUrl({ ...product }));
});

test('uses only brand and name from a full catalogue product', () => {
  const catalogue = JSON.parse(readFileSync('data/catalogue.json', 'utf8')) as Array<
    { brand: string; name: string } & Record<string, unknown>
  >;
  const product = catalogue[0];
  const url = whereToBuyUrl(product);
  assert.equal(url, whereToBuyUrl({ brand: product.brand, name: product.name }));
  assert.equal(query(url), `${product.brand} ${product.name} buy`);
  assert.deepEqual([...new URL(url).searchParams.keys()], ['q']);
  assert.ok(!url.includes(String(product.id)));
  assert.ok(!url.includes(String(product.price_inr)));
});
