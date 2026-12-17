import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_BODY_BYTES, readLimited } from '../lib/readLimited.ts';

const encoder = new TextEncoder();

/** A stream that hands out the given chunks one per pull and counts the pulls. */
function streamOf(chunks: Uint8Array[]): { stream: ReadableStream<Uint8Array>; pulls: () => number } {
  let next = 0;
  let pulled = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      pulled += 1;
      if (next < chunks.length) controller.enqueue(chunks[next++]);
      else controller.close();
    },
  });
  return { stream, pulls: () => pulled };
}

function chunksOf(totalBytes: number, chunkBytes: number): Uint8Array[] {
  const out: Uint8Array[] = [];
  for (let left = totalBytes; left > 0; left -= chunkBytes) {
    out.push(new Uint8Array(Math.min(chunkBytes, left)).fill(97));
  }
  return out;
}

// NFR3.6, FR2.1: the limit is 32 KB, measured on bytes actually read.

test('the limit is 32768 bytes', () => {
  assert.equal(MAX_BODY_BYTES, 32768);
});

test('reads a body under the limit as text', async () => {
  const { stream } = streamOf([encoder.encode('{"a":'), encoder.encode('1}')]);
  assert.deepEqual(await readLimited(stream), { ok: true, text: '{"a":1}' });
});

test('a body of exactly 32768 bytes is accepted', async () => {
  const { stream } = streamOf(chunksOf(32768, 1000));
  const result = await readLimited(stream);
  assert.equal(result.ok, true);
  assert.equal(result.ok && result.text.length, 32768);
});

test('a body one byte over the limit is refused and reading stops early', async () => {
  const { stream, pulls } = streamOf(chunksOf(32769 + 100000, 1024));
  assert.deepEqual(await readLimited(stream), { ok: false, error: 'too_large' });
  // 33 chunks of 1024 bytes cross the limit; the other ~100 chunks are never pulled.
  assert.ok(pulls() <= 36, `pulled ${pulls()} chunks`);
});

test('the limit counts bytes, not characters', async () => {
  // 20000 two-byte characters are 40000 bytes.
  const { stream } = streamOf([encoder.encode('é'.repeat(20000))]);
  assert.deepEqual(await readLimited(stream), { ok: false, error: 'too_large' });
});

test('a missing or lying Content-Length header changes nothing', async () => {
  const big = new Response('x'.repeat(40000), { headers: { 'content-length': '5' } });
  assert.deepEqual(await readLimited(big.body), { ok: false, error: 'too_large' });

  const small = new Response('{"ok":true}', { headers: { 'content-length': '99999' } });
  assert.deepEqual(await readLimited(small.body), { ok: true, text: '{"ok":true}' });

  const none = new Response('{"n":1}');
  assert.equal(none.headers.get('content-length'), null);
  assert.deepEqual(await readLimited(none.body), { ok: true, text: '{"n":1}' });
});

test('an empty or missing body gives an empty text', async () => {
  assert.deepEqual(await readLimited(null), { ok: true, text: '' });
  const { stream } = streamOf([]);
  assert.deepEqual(await readLimited(stream), { ok: true, text: '' });
});

test('a multi-byte character split across chunks is decoded whole', async () => {
  const euro = encoder.encode('€');
  const { stream } = streamOf([euro.slice(0, 1), euro.slice(1)]);
  assert.deepEqual(await readLimited(stream), { ok: true, text: '€' });
});

test('an abort signal ends a stream that never delivers', async () => {
  const hanging = new ReadableStream<Uint8Array>({ pull: () => new Promise<void>(() => {}) });
  const controller = new AbortController();
  const pending = readLimited(hanging, { signal: controller.signal });
  controller.abort();
  assert.deepEqual(await pending, { ok: false, error: 'aborted' });

  const already = new AbortController();
  already.abort();
  const hanging2 = new ReadableStream<Uint8Array>({ pull: () => new Promise<void>(() => {}) });
  assert.deepEqual(await readLimited(hanging2, { signal: already.signal }), {
    ok: false,
    error: 'aborted',
  });
});
