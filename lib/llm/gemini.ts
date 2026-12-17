// Gemini adapter (B4): builds the HTTP request, reads the HTTP answer. Plain `fetch`, no SDK.
// The key goes in the x-goog-api-key header, never in the URL (NFR2.4). Every failure comes
// back as one of the fixed kinds; the raw error text and the request are never passed on, so
// a key echoed by a provider cannot reach a log or a response (NFR2.3).

import type { FetchLike, LlmProvider, ProviderRequest, ProviderResult } from './types.ts';

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

export interface GeminiOptions {
  apiKey: string | null;
  model: string;
  fetchImpl?: FetchLike;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function isAbortError(error: unknown): boolean {
  const name = asRecord(error)?.name;
  return name === 'AbortError' || name === 'TimeoutError';
}

/** Reads a parsed Gemini answer: candidates[0] text parts (thoughts ignored) and finishReason. */
function readAnswer(data: unknown): ProviderResult {
  const root = asRecord(data);
  if (!root) return { ok: false, kind: 'bad_json' };
  const candidates = root.candidates;
  const first = Array.isArray(candidates) ? asRecord(candidates[0]) : null;
  if (!first) return { ok: false, kind: 'refused' };

  const finish = first.finishReason;
  if (finish === 'MAX_TOKENS') return { ok: false, kind: 'truncated' };
  if (typeof finish === 'string' && finish !== 'STOP' && finish !== 'FINISH_REASON_UNSPECIFIED') {
    return { ok: false, kind: 'refused' }; // SAFETY, RECITATION, BLOCKLIST and the like
  }

  const parts = asRecord(first.content)?.parts;
  const text = Array.isArray(parts)
    ? parts
        .map(asRecord)
        .filter((part) => part !== null && typeof part.text === 'string' && part.thought !== true)
        .map((part) => (part as { text: string }).text)
        .join('')
    : '';
  if (text.trim() === '') return { ok: false, kind: 'refused' };
  return { ok: true, text };
}

export function createGeminiProvider(options: GeminiOptions): LlmProvider {
  const apiKey = options.apiKey ? options.apiKey : null;
  const fetchImpl: FetchLike = options.fetchImpl ?? ((url, init) => fetch(url, init));
  const url = `${BASE_URL}/${encodeURIComponent(options.model)}:generateContent`;

  return {
    name: 'gemini',
    enabled: apiKey !== null,
    async generateJson(request: ProviderRequest): Promise<ProviderResult> {
      if (apiKey === null) return { ok: false, kind: 'no_key' };
      const body = {
        systemInstruction: { parts: [{ text: request.system }] },
        // The picture, when there is one, goes first as an inlineData part (REST field names).
        contents: [
          {
            role: 'user',
            parts: [
              ...(request.image
                ? [{ inlineData: { mimeType: request.image.mimeType, data: request.image.base64 } }]
                : []),
              { text: request.user },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          ...(request.jsonSchema ? { responseJsonSchema: request.jsonSchema } : {}),
          maxOutputTokens: request.maxOutputTokens,
          temperature: request.temperature ?? 0.2,
          // Lowest reasoning setting; Google does not promise it is fully off (NFR5.3).
          thinkingConfig: { thinkingLevel: 'low' },
        },
      };

      let raw: string;
      try {
        const response = await fetchImpl(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify(body),
          signal: request.signal,
        });
        if (!response.ok) return { ok: false, kind: 'http_error' };
        raw = await response.text();
      } catch (error) {
        const timedOut = request.signal.aborted || isAbortError(error);
        return { ok: false, kind: timedOut ? 'timeout' : 'http_error' };
      }

      let data: unknown;
      try {
        data = JSON.parse(raw);
      } catch {
        return { ok: false, kind: 'bad_json' };
      }
      return readAnswer(data);
    },
  };
}
