// Shared fixtures for the analysis tests (A3 to A5): the SPEC section 8 example, tiny photo
// byte arrays, and a multipart body builder. No real photo, key or network.

export const SPEC_EXAMPLE = {
  photo_quality: { usable: true, reason: null },
  skin_type: 'combination',
  concerns: [
    { type: 'acne', severity: 'mild', zones: ['chin', 'forehead'] },
    { type: 'dark_spots', severity: 'moderate', zones: ['left_cheek', 'right_cheek'] },
  ],
  sensitivity_flags: ['redness'],
  referral_flag: false,
  confidence: 'medium',
} as const;

export const GOOD_SUMMARY =
  'Your skin looks combination, with mild acne on the chin and forehead. There are also moderate dark spots on both cheeks.';

/** What a model returns for the SPEC example, with a summary that passes the checks. */
export function modelAnswer(over: Record<string, unknown> = {}): string {
  return JSON.stringify({ ...SPEC_EXAMPLE, summary: GOOD_SUMMARY, ...over });
}

export const JPEG_BYTES = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 1, 2, 3]);
export const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 1, 2]);
export const GIF_BYTES = new TextEncoder().encode('GIF89a-not-allowed');
export const WEBP_BYTES = new TextEncoder().encode('RIFF\u0000\u0000\u0000\u0000WEBPVP8 ');
export const TEXT_BYTES = new TextEncoder().encode('this is plain text, not a picture');

export interface Part {
  name: string;
  filename?: string;
  type?: string;
  data: Uint8Array | string;
}

const BOUNDARY = '----analyze-test-boundary';

/** A multipart/form-data body built by hand. */
export function multipart(parts: Part[]): { bytes: Uint8Array; contentType: string } {
  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  for (const part of parts) {
    let head = `--${BOUNDARY}\r\nContent-Disposition: form-data; name="${part.name}"`;
    if (part.filename !== undefined) head += `; filename="${part.filename}"`;
    head += '\r\n';
    if (part.type !== undefined) head += `Content-Type: ${part.type}\r\n`;
    head += '\r\n';
    chunks.push(encoder.encode(head));
    chunks.push(typeof part.data === 'string' ? encoder.encode(part.data) : part.data);
    chunks.push(encoder.encode('\r\n'));
  }
  chunks.push(encoder.encode(`--${BOUNDARY}--\r\n`));
  const total = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { bytes, contentType: `multipart/form-data; boundary=${BOUNDARY}` };
}

/** A request-like object (headers and a body stream) that hands the bytes out in chunks. */
export function requestLike(
  bytes: Uint8Array,
  contentType: string | null,
  options: { chunk?: number; headers?: Record<string, string> } = {},
): { headers: Headers; body: ReadableStream<Uint8Array> } {
  const chunk = options.chunk ?? 1024;
  let offset = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (offset >= bytes.byteLength) controller.close();
      else {
        controller.enqueue(bytes.slice(offset, offset + chunk));
        offset += chunk;
      }
    },
  });
  const headers = new Headers(options.headers ?? {});
  if (contentType !== null) headers.set('content-type', contentType);
  return { headers, body };
}

/** A multipart request holding one `front` file. */
export function photoRequest(data: Uint8Array, filename = 'photo.jpg', type = 'image/jpeg') {
  const { bytes, contentType } = multipart([{ name: 'front', filename, type, data }]);
  return requestLike(bytes, contentType);
}
