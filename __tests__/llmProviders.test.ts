import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROVIDER_ERROR_KINDS, type ProviderRequest } from '../lib/llm/types.ts';
import { createGeminiProvider } from '../lib/llm/gemini.ts';
import { createGroqProvider } from '../lib/llm/groq.ts';
import { fakeFetch, jsonResponse } from './recommendFakes.ts';

const GEMINI_KEY = 'AIza-test-gemini-key-0001';
const GROQ_KEY = 'gsk_test_groq_key_0002';
const schema = { type: 'object', properties: { why: { type: 'object' } } };

function request(signal: AbortSignal = new AbortController().signal): ProviderRequest {
  return { system: 'SYSTEM TEXT with JSON', user: 'USER TEXT', maxOutputTokens: 600, signal, jsonSchema: schema };
}

function geminiAnswer(text: string, finishReason = 'STOP', extraParts: object[] = []) {
  return { candidates: [{ content: { parts: [...extraParts, { text }] }, finishReason }] };
}

function groqAnswer(content: string | null, finish_reason = 'stop') {
  return { choices: [{ message: { role: 'assistant', content }, finish_reason }] };
}

test('the provider error kinds are exactly the six fixed ones', () => {
  assert.deepEqual([...PROVIDER_ERROR_KINDS], [
    'no_key', 'timeout', 'http_error', 'bad_json', 'truncated', 'refused',
  ]);
});

// ---- Gemini (FR5.1, FR5.4, NFR2.4, NFR5.2, NFR5.3) ----

test('gemini sends the documented request with the key only in a header', async () => {
  const f = fakeFetch(() => jsonResponse(geminiAnswer('{"why":{}}')));
  const provider = createGeminiProvider({ apiKey: GEMINI_KEY, model: 'gemini-test', fetchImpl: f.fetch });
  assert.equal(provider.name, 'gemini');
  assert.equal(provider.enabled, true);
  const signal = new AbortController().signal;
  await provider.generateJson(request(signal));

  assert.equal(f.calls.length, 1);
  const call = f.calls[0];
  assert.equal(
    call.url,
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent',
  );
  assert.equal(call.init.method, 'POST');
  assert.equal(call.headers['x-goog-api-key'], GEMINI_KEY);
  assert.equal(call.headers['content-type'], 'application/json');
  assert.equal(call.url.includes(GEMINI_KEY), false);
  assert.equal(call.init.signal, signal);
  assert.deepEqual(call.body, {
    systemInstruction: { parts: [{ text: 'SYSTEM TEXT with JSON' }] },
    contents: [{ role: 'user', parts: [{ text: 'USER TEXT' }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseJsonSchema: schema,
      maxOutputTokens: 600,
      temperature: 0.2,
      thinkingConfig: { thinkingLevel: 'low' },
    },
  });
  assert.equal(JSON.stringify(call.body).includes(GEMINI_KEY), false);
});

test('gemini reads the text parts and ignores thought parts', async () => {
  const f = fakeFetch(() =>
    jsonResponse(geminiAnswer('{"why":{"a":"b"}}', 'STOP', [{ text: 'secret thinking', thought: true }])),
  );
  const provider = createGeminiProvider({ apiKey: GEMINI_KEY, model: 'm', fetchImpl: f.fetch });
  assert.deepEqual(await provider.generateJson(request()), { ok: true, text: '{"why":{"a":"b"}}' });
});

test('gemini: a cut-off answer (MAX_TOKENS) is truncated even when text came back', async () => {
  const f = fakeFetch(() => jsonResponse(geminiAnswer('{"why":{"a":"b', 'MAX_TOKENS')));
  const provider = createGeminiProvider({ apiKey: GEMINI_KEY, model: 'm', fetchImpl: f.fetch });
  assert.deepEqual(await provider.generateJson(request()), { ok: false, kind: 'truncated' });
});

test('gemini: a non-200 status, a network failure and a malformed body each map to one kind', async () => {
  const status = createGeminiProvider({
    apiKey: GEMINI_KEY, model: 'm',
    fetchImpl: fakeFetch(() => jsonResponse({ error: { message: 'model not found' } }, 404)).fetch,
  });
  assert.deepEqual(await status.generateJson(request()), { ok: false, kind: 'http_error' });

  const network = createGeminiProvider({
    apiKey: GEMINI_KEY, model: 'm',
    fetchImpl: fakeFetch(() => { throw new TypeError('fetch failed'); }).fetch,
  });
  assert.deepEqual(await network.generateJson(request()), { ok: false, kind: 'http_error' });

  const garbage = createGeminiProvider({
    apiKey: GEMINI_KEY, model: 'm',
    fetchImpl: fakeFetch(() => new Response('<html>oops</html>', { status: 200 })).fetch,
  });
  assert.deepEqual(await garbage.generateJson(request()), { ok: false, kind: 'bad_json' });
});

test('gemini: an abort is a timeout', async () => {
  const controller = new AbortController();
  const f = fakeFetch(() => {
    controller.abort();
    throw new DOMException('aborted', 'AbortError');
  });
  const provider = createGeminiProvider({ apiKey: GEMINI_KEY, model: 'm', fetchImpl: f.fetch });
  assert.deepEqual(await provider.generateJson(request(controller.signal)), { ok: false, kind: 'timeout' });
});

test('gemini: empty, blocked and safety-stopped answers are refused', async () => {
  const bodies: unknown[] = [
    { candidates: [] },
    {},
    { promptFeedback: { blockReason: 'SAFETY' } },
    geminiAnswer('', 'STOP'),
    geminiAnswer('partial', 'SAFETY'),
    { candidates: [{ finishReason: 'STOP' }] },
  ];
  for (const body of bodies) {
    const provider = createGeminiProvider({
      apiKey: GEMINI_KEY, model: 'm', fetchImpl: fakeFetch(() => jsonResponse(body)).fetch,
    });
    assert.deepEqual(await provider.generateJson(request()), { ok: false, kind: 'refused' }, JSON.stringify(body));
  }
});

test('gemini: no key means no_key, no call, and the provider reports itself off', async () => {
  const f = fakeFetch(() => jsonResponse({}));
  for (const apiKey of [null, '']) {
    const provider = createGeminiProvider({ apiKey, model: 'm', fetchImpl: f.fetch });
    assert.equal(provider.enabled, false);
    assert.deepEqual(await provider.generateJson(request()), { ok: false, kind: 'no_key' });
  }
  assert.equal(f.calls.length, 0);
});

test('gemini: the text of a failing fetch, which may echo the key, never comes back', async () => {
  const provider = createGeminiProvider({
    apiKey: GEMINI_KEY, model: 'm',
    fetchImpl: fakeFetch(() => { throw new Error(`request failed for key ${GEMINI_KEY}`); }).fetch,
  });
  const result = await provider.generateJson(request());
  assert.deepEqual(result, { ok: false, kind: 'http_error' });
  assert.equal(JSON.stringify(result).includes(GEMINI_KEY), false);
});

// ---- Groq ----

test('groq sends the documented request with the key only in the Authorization header', async () => {
  const f = fakeFetch(() => jsonResponse(groqAnswer('{"why":{}}')));
  const provider = createGroqProvider({ apiKey: GROQ_KEY, model: 'qwen/test-model', fetchImpl: f.fetch });
  assert.equal(provider.name, 'groq');
  const signal = new AbortController().signal;
  await provider.generateJson(request(signal));

  const call = f.calls[0];
  assert.equal(call.url, 'https://api.groq.com/openai/v1/chat/completions');
  assert.equal(call.init.method, 'POST');
  assert.equal(call.headers.authorization ?? call.headers.Authorization, `Bearer ${GROQ_KEY}`);
  assert.equal(call.headers['x-goog-api-key'], undefined);
  assert.equal(call.url.includes(GROQ_KEY), false);
  assert.equal(call.init.signal, signal);
  assert.deepEqual(call.body, {
    model: 'qwen/test-model',
    messages: [
      { role: 'system', content: 'SYSTEM TEXT with JSON' },
      { role: 'user', content: 'USER TEXT' },
    ],
    temperature: 0.2,
    max_completion_tokens: 600,
    response_format: { type: 'json_object' },
    reasoning_effort: 'none',
    reasoning_format: 'hidden',
  });
  assert.equal(JSON.stringify(call.body).includes(GROQ_KEY), false);
});

test('groq reads the first choice\'s content', async () => {
  const provider = createGroqProvider({
    apiKey: GROQ_KEY, model: 'm',
    fetchImpl: fakeFetch(() => jsonResponse(groqAnswer('{"why":{"a":"b"}}'))).fetch,
  });
  assert.deepEqual(await provider.generateJson(request()), { ok: true, text: '{"why":{"a":"b"}}' });
});

test('groq: finish reason length is truncated; a filtered or empty answer is refused', async () => {
  const cases: Array<[unknown, string]> = [
    [groqAnswer('{"why":{"a":"b', 'length'), 'truncated'],
    [groqAnswer('text', 'content_filter'), 'refused'],
    [groqAnswer('', 'stop'), 'refused'],
    [groqAnswer(null, 'stop'), 'refused'],
    [{ choices: [] }, 'refused'],
    [{}, 'refused'],
  ];
  for (const [body, kind] of cases) {
    const provider = createGroqProvider({
      apiKey: GROQ_KEY, model: 'm', fetchImpl: fakeFetch(() => jsonResponse(body)).fetch,
    });
    assert.deepEqual(await provider.generateJson(request()), { ok: false, kind }, JSON.stringify(body));
  }
});

test('groq: status, network failure, malformed body, abort and a missing key map to fixed kinds', async () => {
  const status = createGroqProvider({
    apiKey: GROQ_KEY, model: 'm', fetchImpl: fakeFetch(() => jsonResponse({ error: 'rate' }, 429)).fetch,
  });
  assert.deepEqual(await status.generateJson(request()), { ok: false, kind: 'http_error' });

  const network = createGroqProvider({
    apiKey: GROQ_KEY, model: 'm', fetchImpl: fakeFetch(() => { throw new Error(`down ${GROQ_KEY}`); }).fetch,
  });
  const failed = await network.generateJson(request());
  assert.deepEqual(failed, { ok: false, kind: 'http_error' });
  assert.equal(JSON.stringify(failed).includes(GROQ_KEY), false);

  const garbage = createGroqProvider({
    apiKey: GROQ_KEY, model: 'm', fetchImpl: fakeFetch(() => new Response('nope')).fetch,
  });
  assert.deepEqual(await garbage.generateJson(request()), { ok: false, kind: 'bad_json' });

  const controller = new AbortController();
  const aborting = createGroqProvider({
    apiKey: GROQ_KEY, model: 'm',
    fetchImpl: fakeFetch(() => { controller.abort(); throw new DOMException('x', 'AbortError'); }).fetch,
  });
  assert.deepEqual(await aborting.generateJson(request(controller.signal)), { ok: false, kind: 'timeout' });

  const f = fakeFetch(() => jsonResponse({}));
  const noKey = createGroqProvider({ apiKey: null, model: 'm', fetchImpl: f.fetch });
  assert.equal(noKey.enabled, false);
  assert.deepEqual(await noKey.generateJson(request()), { ok: false, kind: 'no_key' });
  assert.equal(f.calls.length, 0);
});
