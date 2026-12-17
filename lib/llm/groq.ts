// Groq adapter (B4): OpenAI-compatible chat completions over plain `fetch`, no SDK. The key
// goes in the Authorization header, never in the URL (NFR2.4). Every failure comes back as
// one of the fixed kinds; the raw error text and the request are never passed on (NFR2.3).

import type { FetchLike, LlmProvider, ProviderRequest, ProviderResult } from './types.ts';

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

export interface GroqOptions {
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

/** Reads a parsed answer: choices[0].message.content and finish_reason. */
function readAnswer(data: unknown): ProviderResult {
  const root = asRecord(data);
  if (!root) return { ok: false, kind: 'bad_json' };
  const choices = root.choices;
  const first = Array.isArray(choices) ? asRecord(choices[0]) : null;
  if (!first) return { ok: false, kind: 'refused' };

  const finish = first.finish_reason;
  if (finish === 'length') return { ok: false, kind: 'truncated' };
  if (typeof finish === 'string' && finish !== 'stop') return { ok: false, kind: 'refused' };

  const content = asRecord(first.message)?.content;
  if (typeof content !== 'string' || content.trim() === '') return { ok: false, kind: 'refused' };
  return { ok: true, text: content };
}

export function createGroqProvider(options: GroqOptions): LlmProvider {
  const apiKey = options.apiKey ? options.apiKey : null;
  const fetchImpl: FetchLike = options.fetchImpl ?? ((url, init) => fetch(url, init));

  return {
    name: 'groq',
    enabled: apiKey !== null,
    async generateJson(request: ProviderRequest): Promise<ProviderResult> {
      if (apiKey === null) return { ok: false, kind: 'no_key' };
      // JSON mode (not schema mode); the schema is stated in the prompt and our own parser
      // validates the answer in every case.
      const body = {
        model: options.model,
        messages: [
          { role: 'system', content: request.system },
          {
            role: 'user',
            // With a picture the content is a list of parts (OpenAI style, data URL); without
            // one it stays the plain string B4 sends.
            content: request.image
              ? [
                  { type: 'text', text: request.user },
                  {
                    type: 'image_url',
                    image_url: { url: `data:${request.image.mimeType};base64,${request.image.base64}` },
                  },
                ]
              : request.user,
          },
        ],
        temperature: request.temperature ?? 0.2,
        max_completion_tokens: request.maxOutputTokens,
        response_format: { type: 'json_object' },
        reasoning_effort: 'none',
        reasoning_format: 'hidden',
      };

      let raw: string;
      try {
        const response = await fetchImpl(GROQ_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json', Authorization: `Bearer ${apiKey}` },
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
