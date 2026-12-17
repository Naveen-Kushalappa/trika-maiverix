// Reads a request body up to a byte limit (FR2.1, NFR3.6). The size is counted on the bytes
// actually read, chunk by chunk; any Content-Length header is ignored, and reading stops as
// soon as the limit is passed. An optional abort signal (the route's deadline) ends a read
// that would otherwise hang. `readBytesLimited` is the byte-level reader (also used for the
// photo upload, A3); `readLimited` decodes its bytes as text.

/** The request body limit: 32 KB. */
export const MAX_BODY_BYTES = 32768;

export type ReadResult =
  | { ok: true; text: string }
  | { ok: false; error: 'too_large' | 'aborted' };

export type ReadBytesResult =
  | { ok: true; bytes: Uint8Array }
  | { ok: false; error: 'too_large' | 'aborted' };

export interface ReadLimitedOptions {
  maxBytes?: number;
  signal?: AbortSignal;
}

export async function readBytesLimited(
  body: ReadableStream<Uint8Array> | null,
  options: ReadLimitedOptions = {},
): Promise<ReadBytesResult> {
  if (body === null) return { ok: true, bytes: new Uint8Array(0) };
  const maxBytes = options.maxBytes ?? MAX_BODY_BYTES;
  const signal = options.signal;
  if (signal?.aborted) {
    void body.cancel().catch(() => {});
    return { ok: false, error: 'aborted' };
  }

  const reader = body.getReader();
  const aborted = new Promise<'aborted'>((resolve) => {
    signal?.addEventListener('abort', () => resolve('aborted'), { once: true });
  });

  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const step = await Promise.race([reader.read(), aborted]);
      if (step === 'aborted') {
        void reader.cancel().catch(() => {});
        return { ok: false, error: 'aborted' };
      }
      if (step.done) break;
      total += step.value.byteLength;
      if (total > maxBytes) {
        void reader.cancel().catch(() => {});
        return { ok: false, error: 'too_large' };
      }
      chunks.push(step.value);
    }
  } catch {
    // A stream that errors is a body we cannot read: treat it like an aborted read.
    return { ok: false, error: 'aborted' };
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, bytes };
}

export async function readLimited(
  body: ReadableStream<Uint8Array> | null,
  options: ReadLimitedOptions = {},
): Promise<ReadResult> {
  const read = await readBytesLimited(body, options);
  return read.ok ? { ok: true, text: new TextDecoder().decode(read.bytes) } : read;
}
