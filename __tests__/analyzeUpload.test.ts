import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_PHOTO_BYTES, readPhoto } from '../lib/analyzeUpload.ts';
import {
  GIF_BYTES,
  JPEG_BYTES,
  PNG_BYTES,
  TEXT_BYTES,
  WEBP_BYTES,
  multipart,
  photoRequest,
  requestLike,
} from './analyzeFakes.ts';

test('the request limit is 4 MB (FR1.2)', () => {
  assert.equal(MAX_PHOTO_BYTES, 4 * 1024 * 1024);
});

test('a JPEG and a PNG pass; the type is judged from the bytes (FR1.1, FR1.2)', async () => {
  const jpeg = await readPhoto(photoRequest(JPEG_BYTES));
  assert.deepEqual(jpeg, { ok: true, mimeType: 'image/jpeg', bytes: JPEG_BYTES });
  const png = await readPhoto(photoRequest(PNG_BYTES, 'photo.png', 'image/png'));
  assert.deepEqual(png, { ok: true, mimeType: 'image/png', bytes: PNG_BYTES });
  // The name and the declared type are not trusted either way.
  const mislabelled = await readPhoto(photoRequest(PNG_BYTES, 'photo.txt', 'text/plain'));
  assert.deepEqual(mislabelled, { ok: true, mimeType: 'image/png', bytes: PNG_BYTES });
});

test('a file named .jpg that holds text is refused; WebP and GIF are refused (FR1.2)', async () => {
  for (const [label, bytes] of [['text', TEXT_BYTES], ['webp', WEBP_BYTES], ['gif', GIF_BYTES]] as const) {
    const result = await readPhoto(photoRequest(bytes, 'photo.jpg', 'image/jpeg'));
    assert.deepEqual(result, { ok: false, error: 'invalid_photo' }, label);
  }
  // A JPEG header that is too short to be a JPEG is not one.
  const short = await readPhoto(photoRequest(new Uint8Array([0xff, 0xd8])));
  assert.deepEqual(short, { ok: false, error: 'invalid_photo' });
});

test('an empty file and a missing or non-file front field are refused (FR1.1)', async () => {
  assert.deepEqual(await readPhoto(photoRequest(new Uint8Array(0))), { ok: false, error: 'invalid_photo' });

  const none = multipart([{ name: 'left', filename: 'l.jpg', type: 'image/jpeg', data: JPEG_BYTES }]);
  assert.deepEqual(await readPhoto(requestLike(none.bytes, none.contentType)), { ok: false, error: 'invalid_photo' });

  const asText = multipart([{ name: 'front', data: 'just a string' }]);
  assert.deepEqual(await readPhoto(requestLike(asText.bytes, asText.contentType)), { ok: false, error: 'invalid_photo' });

  const nothing = multipart([]);
  assert.deepEqual(await readPhoto(requestLike(nothing.bytes, nothing.contentType)), { ok: false, error: 'invalid_photo' });
});

test('other fields are ignored: only front is read (FR1.1)', async () => {
  const body = multipart([
    { name: 'left', filename: 'l.png', type: 'image/png', data: PNG_BYTES },
    { name: 'note', data: 'hello' },
    { name: 'front', filename: 'f.jpg', type: 'image/jpeg', data: JPEG_BYTES },
    { name: 'right', filename: 'r.txt', type: 'text/plain', data: TEXT_BYTES },
  ]);
  assert.deepEqual(await readPhoto(requestLike(body.bytes, body.contentType)), {
    ok: true,
    mimeType: 'image/jpeg',
    bytes: JPEG_BYTES,
  });
});

test('a wrong or missing content type, or a broken multipart body, is refused (NFR2.4)', async () => {
  const good = multipart([{ name: 'front', filename: 'f.jpg', type: 'image/jpeg', data: JPEG_BYTES }]);
  for (const type of ['application/json', 'text/plain', 'image/jpeg', 'multipart/form-data', null]) {
    const result = await readPhoto(requestLike(good.bytes, type));
    assert.deepEqual(result, { ok: false, error: 'invalid_photo' }, String(type));
  }
  const broken = await readPhoto(requestLike(new TextEncoder().encode('--nope\r\ngarbage'), good.contentType));
  assert.deepEqual(broken, { ok: false, error: 'invalid_photo' });
  const raw = await readPhoto(requestLike(JPEG_BYTES, good.contentType));
  assert.deepEqual(raw, { ok: false, error: 'invalid_photo' });
});

test('a body over the limit is read as a stream, stops at the limit and is too large (FR1.2, NFR2.4)', async () => {
  // An endless stream of 1 MB chunks: only a hard limit can end the read.
  let pulled = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      pulled += 1;
      controller.enqueue(new Uint8Array(1024 * 1024).fill(97));
    },
  });
  const headers = new Headers({ 'content-type': 'multipart/form-data; boundary=x' });
  const result = await readPhoto({ headers, body });
  assert.deepEqual(result, { ok: false, error: 'payload_too_large' });
  assert.ok(pulled <= 7, `pulled ${pulled} chunks`);
});

test('the limit counts the bytes read: a lying length header changes nothing (NFR2.4)', async () => {
  const big = multipart([{ name: 'front', filename: 'f.jpg', type: 'image/jpeg', data: new Uint8Array(600).fill(1) }]);
  const lyingSmall = requestLike(big.bytes, big.contentType, { headers: { 'content-length': '10' } });
  assert.deepEqual(await readPhoto(lyingSmall, { maxBytes: 500 }), { ok: false, error: 'payload_too_large' });

  const small = multipart([{ name: 'front', filename: 'f.jpg', type: 'image/jpeg', data: JPEG_BYTES }]);
  const lyingBig = requestLike(small.bytes, small.contentType, { headers: { 'content-length': '99999999' } });
  assert.equal((await readPhoto(lyingBig)).ok, true);
});

test('a body of exactly the limit passes the size check; one byte more does not', async () => {
  const body = multipart([{ name: 'front', filename: 'f.jpg', type: 'image/jpeg', data: JPEG_BYTES }]);
  const size = body.bytes.byteLength;
  assert.equal((await readPhoto(requestLike(body.bytes, body.contentType), { maxBytes: size })).ok, true);
  assert.deepEqual(await readPhoto(requestLike(body.bytes, body.contentType), { maxBytes: size - 1 }), {
    ok: false,
    error: 'payload_too_large',
  });
});

test('a stream that fails and a read that is aborted give invalid_photo, never a throw', async () => {
  const headers = new Headers({ 'content-type': 'multipart/form-data; boundary=x' });
  const failing = new ReadableStream<Uint8Array>({
    pull(controller) {
      controller.error(new Error('socket closed'));
    },
  });
  assert.deepEqual(await readPhoto({ headers, body: failing }), { ok: false, error: 'invalid_photo' });

  const controller = new AbortController();
  const hanging = new ReadableStream<Uint8Array>({ pull: () => new Promise(() => {}) });
  const pending = readPhoto({ headers, body: hanging }, { signal: controller.signal });
  controller.abort();
  assert.deepEqual(await pending, { ok: false, error: 'invalid_photo' });

  assert.deepEqual(await readPhoto({ headers, body: null }), { ok: false, error: 'invalid_photo' });
});
