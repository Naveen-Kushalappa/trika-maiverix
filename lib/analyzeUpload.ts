// Reads the photo of POST /api/analyze (A3, FR1.1, FR1.2, NFR2.4): the multipart body is read
// as a stream with a hard byte limit, the `front` file is taken out, and its type is judged from
// its first bytes (JPEG or PNG), never from its name or declared type. The photo stays in memory:
// nothing is written anywhere. Server only; no Next.js imports.

import { readBytesLimited } from './readLimited.ts';

/** The request limit: 4 MB, below Vercel's 4.5 MB body limit. */
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

export type PhotoMime = 'image/jpeg' | 'image/png';

export type PhotoResult =
  | { ok: true; mimeType: PhotoMime; bytes: Uint8Array }
  | { ok: false; error: 'invalid_photo' | 'payload_too_large' };

/** The part of a Request that is read here, so tests can pass a plain object. */
export interface UploadRequest {
  headers: Headers;
  body: ReadableStream<Uint8Array> | null;
}

export interface ReadPhotoOptions {
  maxBytes?: number;
  /** The route's deadline: it ends a read that would otherwise hang. */
  signal?: AbortSignal;
}

const INVALID = { ok: false, error: 'invalid_photo' } as const;

const JPEG_MAGIC = [0xff, 0xd8, 0xff];
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function startsWith(bytes: Uint8Array, magic: readonly number[]): boolean {
  return bytes.length >= magic.length && magic.every((byte, index) => bytes[index] === byte);
}

/** The image type from the first bytes, or null when it is neither a JPEG nor a PNG. */
export function sniffImageType(bytes: Uint8Array): PhotoMime | null {
  if (startsWith(bytes, JPEG_MAGIC)) return 'image/jpeg';
  if (startsWith(bytes, PNG_MAGIC)) return 'image/png';
  return null;
}

/**
 * Reads and checks the uploaded photo. Never throws: every problem is `invalid_photo`
 * (missing, unreadable, wrong content type, not a JPEG or PNG) or `payload_too_large`.
 */
export async function readPhoto(
  request: UploadRequest,
  options: ReadPhotoOptions = {},
): Promise<PhotoResult> {
  const contentType = request.headers.get('content-type') ?? '';
  if (!/^multipart\/form-data\s*;.*boundary=/i.test(contentType)) return INVALID;

  const read = await readBytesLimited(request.body, {
    maxBytes: options.maxBytes ?? MAX_PHOTO_BYTES,
    signal: options.signal,
  });
  if (!read.ok) return read.error === 'too_large' ? { ok: false, error: 'payload_too_large' } : INVALID;

  try {
    // The platform's own multipart parser; the limit above is already enforced.
    const form = await new Response(read.bytes as BodyInit, { headers: { 'content-type': contentType } }).formData();
    const front = form.get('front');
    if (front === null || typeof front === 'string') return INVALID;
    const bytes = new Uint8Array(await front.arrayBuffer());
    const mimeType = sniffImageType(bytes);
    return mimeType === null ? INVALID : { ok: true, mimeType, bytes };
  } catch {
    return INVALID;
  }
}
