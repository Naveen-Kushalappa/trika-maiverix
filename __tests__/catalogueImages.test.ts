import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// next/image throws, and the whole recommendations page goes blank, for an image whose host is not
// listed in next.config.ts. This keeps the catalogue and the allowed hosts in step.

const catalogue = JSON.parse(readFileSync('data/catalogue.json', 'utf8')) as Array<{
  id: string;
  image_url?: string;
}>;
const config = readFileSync('next.config.ts', 'utf8');

const allowedHosts = new Set(
  [...config.matchAll(/protocol:\s*'https',\s*hostname:\s*'([^']+)'/g)].map((m) => m[1]),
);

test('every catalogue image is served over https from a host next.config.ts allows', () => {
  assert.ok(allowedHosts.size > 0, 'no allowed hosts found in next.config.ts');
  const problems: string[] = [];
  for (const product of catalogue) {
    if (!product.image_url) continue;
    let url: URL;
    try {
      url = new URL(product.image_url);
    } catch {
      problems.push(`${product.id}: not a valid URL`);
      continue;
    }
    if (url.protocol !== 'https:') problems.push(`${product.id}: ${url.protocol} is not https`);
    else if (!allowedHosts.has(url.hostname)) problems.push(`${product.id}: host ${url.hostname} is not in next.config.ts`);
  }
  assert.deepEqual(problems, []);
});

test('no allowed image host is listed twice or unused', () => {
  const used = new Set(
    catalogue.filter((p) => p.image_url).map((p) => new URL(p.image_url as string).hostname),
  );
  const listed = [...config.matchAll(/hostname:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.equal(new Set(listed).size, listed.length, 'a host is listed twice');
  const unused = listed.filter((h) => !used.has(h));
  // An unused host is harmless; this only reports it so the list does not grow without a reason.
  assert.ok(unused.length <= 5, `many unused hosts: ${unused.join(', ')}`);
});
