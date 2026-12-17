import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ANALYZE_DEADLINE_MS, handleAnalyze } from '../lib/analyzeService.ts';
import { ANALYSIS_JSON_SCHEMA, buildAnalyzePrompt } from '../lib/analyzePrompt.ts';
import { createBudget } from '../lib/llm/budget.ts';
import type { AnalyzeDeps } from '../lib/analyzeService.ts';
import { fakeClock, fakeProvider, type FakeBehaviour } from './recommendFakes.ts';
import { GOOD_SUMMARY, JPEG_BYTES, PNG_BYTES, modelAnswer } from './analyzeFakes.ts';

type Line = Record<string, unknown>;

const photo = { ok: true as const, mimeType: 'image/jpeg' as const, bytes: JPEG_BYTES };
const JPEG_BASE64 = '/9j/4AAQSkZJRgABAgM=';

const TEMPLATE_FOR_SPEC_EXAMPLE =
  'Your skin type looks combination. We noticed mild acne on the chin and forehead and moderate dark spots on the left cheek and right cheek. We also saw some redness, so your skin may be sensitive.';

const QUALITY_FAIL = (reason: string) => ({
  photo_quality: { usable: false, reason },
  skin_type: null,
  concerns: [],
  sensitivity_flags: [],
  referral_flag: false,
  confidence: 'low',
  summary: null,
});

const good: FakeBehaviour = { text: modelAnswer() };
const invalid: FakeBehaviour = { text: modelAnswer({ skin_type: 'sensitive' }) };

interface Setup {
  deps: AnalyzeDeps;
  clock: ReturnType<typeof fakeClock>;
  logs: Line[];
  gemini: ReturnType<typeof fakeProvider>;
  groq: ReturnType<typeof fakeProvider>;
}

function setup(
  gemini: FakeBehaviour,
  groq: FakeBehaviour,
  options: {
    cap?: number;
    disabled?: boolean;
    geminiCost?: number;
    groqCost?: number;
    geminiEnabled?: boolean;
    groqEnabled?: boolean;
  } = {},
): Setup {
  const clock = fakeClock();
  const logs: Line[] = [];
  const g = fakeProvider('gemini', gemini, { cost: options.geminiCost, advance: clock.advance, enabled: options.geminiEnabled });
  const q = fakeProvider('groq', groq, { cost: options.groqCost, advance: clock.advance, enabled: options.groqEnabled });
  const deps: AnalyzeDeps = {
    providers: [g, q],
    budget: createBudget({ cap: options.cap ?? 150, disabled: options.disabled ?? false, now: clock.now }),
    maxOutputTokens: 1500,
    now: clock.now,
    setTimer: clock.setTimer,
    log: (line) => logs.push({ ...line }),
  };
  return { deps, clock, logs, gemini: g, groq: q };
}

type Photo = Parameters<typeof handleAnalyze>[0]['photo'];

async function run(s: Setup, input: { photo?: Photo; startedAt?: number } = {}) {
  const result = await handleAnalyze({ photo: input.photo ?? photo, startedAt: input.startedAt ?? s.clock.now() }, s.deps);
  return result as { status: number; body: Record<string, unknown> };
}

const SOURCES = ['gemini', 'groq', 'none'];
const OUTCOMES = ['ok', 'unusable_photo', 'invalid', 'timeout', 'error', 'disabled', 'capped', 'refused'];

/** Every line has exactly the allowed fields and values; the last line is the one summary line. */
function assertLogShape(lines: Line[]): void {
  assert.ok(lines.length >= 1);
  lines.forEach((line, index) => {
    if (index < lines.length - 1) {
      assert.deepEqual(Object.keys(line).sort(), ['ms', 'outcome', 'provider']);
      assert.ok(['gemini', 'groq'].includes(line.provider as string));
      assert.ok(['timeout', 'error', 'invalid'].includes(line.outcome as string));
    } else {
      assert.deepEqual(Object.keys(line).sort(), ['attempts', 'ms', 'outcome', 'source']);
      assert.ok(SOURCES.includes(line.source as string));
      assert.ok(OUTCOMES.includes(line.outcome as string));
      assert.ok([0, 1, 2, 3].includes(line.attempts as number));
    }
    assert.equal(typeof line.ms, 'number');
    assert.ok((line.ms as number) >= 0);
  });
}

// ---- a good answer (FR1.3, FR2.1, FR3) ----

test('a good Gemini answer gives 200 with the section 8 object plus summary, one call, one log line', async () => {
  const s = setup(good, good);
  const result = await run(s);
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, {
    photo_quality: { usable: true, reason: null },
    skin_type: 'combination',
    concerns: [
      { type: 'acne', severity: 'mild', zones: ['chin', 'forehead'] },
      { type: 'dark_spots', severity: 'moderate', zones: ['left_cheek', 'right_cheek'] },
    ],
    sensitivity_flags: ['redness'],
    referral_flag: false,
    confidence: 'medium',
    summary: GOOD_SUMMARY,
  });
  assert.deepEqual(Object.keys(result.body), [
    'photo_quality', 'skin_type', 'concerns', 'sensitivity_flags', 'referral_flag', 'confidence', 'summary',
  ]);
  assert.equal(s.gemini.calls.length, 1);
  assert.equal(s.groq.calls.length, 0);
  assert.deepEqual(s.logs, [{ source: 'gemini', outcome: 'ok', attempts: 1, ms: 0 }]);
});

test('the provider gets the image, the fixed prompt, the schema, temperature 0 and the token limit, nothing else (FR2.1, NFR2.6)', async () => {
  const s = setup(good, good);
  await run(s);
  const request = s.gemini.calls[0];
  const prompt = buildAnalyzePrompt();
  assert.deepEqual(Object.keys(request).sort(), ['image', 'jsonSchema', 'maxOutputTokens', 'signal', 'system', 'temperature', 'user']);
  assert.deepEqual(request.image, { mimeType: 'image/jpeg', base64: JPEG_BASE64 });
  assert.equal(request.temperature, 0);
  assert.equal(request.maxOutputTokens, 1500);
  assert.equal(request.system, prompt.system);
  assert.equal(request.user, prompt.user);
  assert.deepEqual(request.jsonSchema, ANALYSIS_JSON_SCHEMA);
  assert.ok(request.signal instanceof AbortSignal);

  const png = setup(good, good);
  await run(png, { photo: { ok: true, mimeType: 'image/png', bytes: PNG_BYTES } });
  assert.equal(png.gemini.calls[0].image?.mimeType, 'image/png');
});

// ---- the providers, the retry rule and the two-attempt limit (FR2.2, NFR4.1) ----

test('an invalid Gemini answer moves to Groq: two attempts, one failed-attempt line and a Groq summary line', async () => {
  const s = setup(invalid, good);
  const result = await run(s);
  assert.equal(result.status, 200);
  assert.equal(result.body.skin_type, 'combination');
  assert.equal(s.gemini.calls.length, 1);
  assert.equal(s.groq.calls.length, 1);
  assert.deepEqual(s.logs, [
    { provider: 'gemini', outcome: 'invalid', ms: 0 },
    { source: 'groq', outcome: 'ok', attempts: 2, ms: 0 },
  ]);
  assertLogShape(s.logs);
});

test('each failure kind of the first provider is logged with the right outcome and the next provider answers', async () => {
  const kinds: Array<[FakeBehaviour, string]> = [
    [{ fail: 'timeout' }, 'timeout'],
    [{ fail: 'http_error' }, 'error'],
    [{ fail: 'refused' }, 'error'],
    [{ fail: 'no_key' }, 'error'],
    [{ fail: 'bad_json' }, 'invalid'],
    [{ fail: 'truncated' }, 'invalid'],
    [{ text: 'not json at all' }, 'invalid'],
    [{ text: '{"skin_type":"oily"}' }, 'invalid'],
    [{ text: modelAnswer({ confidence: 'sure' }) }, 'invalid'],
  ];
  for (const [behaviour, outcome] of kinds) {
    const s = setup(behaviour, good);
    const result = await run(s);
    assert.equal(result.status, 200, outcome);
    assert.deepEqual(s.logs[0], { provider: 'gemini', outcome, ms: 0 }, JSON.stringify(behaviour));
  }
});

test('when Groq has no key, a failed Gemini attempt is retried once on Gemini (never more than two attempts)', async () => {
  const s = setup({ sequence: [{ fail: 'http_error' }, good] }, good, { groqEnabled: false });
  const result = await run(s);
  assert.equal(result.status, 200);
  assert.equal(s.gemini.calls.length, 2);
  assert.equal(s.groq.calls.length, 0);
  assert.deepEqual(s.logs, [
    { provider: 'gemini', outcome: 'error', ms: 0 },
    { source: 'gemini', outcome: 'ok', attempts: 2, ms: 0 },
  ]);
});

test('when Gemini has no key, Groq is the only provider and is retried once', async () => {
  const s = setup(good, { sequence: [invalid, good] }, { geminiEnabled: false });
  const result = await run(s);
  assert.equal(result.status, 200);
  assert.equal(s.gemini.calls.length, 0);
  assert.equal(s.groq.calls.length, 2);
  assert.deepEqual(s.logs, [
    { provider: 'groq', outcome: 'invalid', ms: 0 },
    { source: 'groq', outcome: 'ok', attempts: 2, ms: 0 },
  ]);
});

test('there are never more than three attempts in total (two with one key), whatever fails', async () => {
  // [label, setup, Gemini calls, Groq calls, attempts]
  const scenarios: Array<[string, Setup, number, number, number]> = [
    ['both fail', setup({ fail: 'http_error' }, { fail: 'refused' }), 2, 1, 3],
    ['both invalid', setup(invalid, invalid), 2, 1, 3],
    ['groq has no image support (an HTTP error) after a failed Gemini', setup({ fail: 'timeout' }, { fail: 'http_error' }), 2, 1, 3],
    ['gemini only', setup({ fail: 'http_error' }, good, { groqEnabled: false }), 2, 0, 2],
    ['groq only', setup(good, { fail: 'http_error' }, { geminiEnabled: false }), 0, 2, 2],
  ];
  for (const [label, s, geminiCalls, groqCalls, attempts] of scenarios) {
    const result = await run(s);
    assert.equal(result.status, 503, label);
    assert.equal(s.gemini.calls.length, geminiCalls, label);
    assert.equal(s.groq.calls.length, groqCalls, label);
    assert.equal((s.logs.at(-1) as Line).attempts, attempts, label);
    assertLogShape(s.logs);
  }
});

// ---- the extra Gemini attempt (FR2.6) ----

test('Gemini fails, Groq fails, then a third call to Gemini answers: 200 from Gemini with attempts 3', async () => {
  const s = setup({ sequence: [{ fail: 'http_error' }, good] }, { fail: 'http_error' });
  const result = await run(s);
  assert.equal(result.status, 200);
  assert.equal(result.body.skin_type, 'combination');
  assert.equal(s.gemini.calls.length, 2);
  assert.equal(s.groq.calls.length, 1);
  assert.deepEqual(s.logs, [
    { provider: 'gemini', outcome: 'error', ms: 0 },
    { provider: 'groq', outcome: 'error', ms: 0 },
    { source: 'gemini', outcome: 'ok', attempts: 3, ms: 0 },
  ]);
  assertLogShape(s.logs);
});

test('the third call gets the time left, at most 12 s, and is made with exactly 6 s left but not with less', async () => {
  // Gemini 7 s, Groq 5 s: 12 s are gone and 6 s left, so the third call is made with a 6 s limit.
  const exact = setup({ sequence: [{ fail: 'http_error' }, good] }, { fail: 'http_error' }, { geminiCost: 7000, groqCost: 5000 });
  assert.equal((await run(exact)).status, 200);
  assert.equal(exact.gemini.calls.length, 2);
  assert.deepEqual(exact.clock.timers, [12000, 6000, 6000]);

  // Plenty of time: the limit is the usual 12 s.
  const plenty = setup({ sequence: [{ fail: 'http_error' }, good] }, { fail: 'http_error' });
  await run(plenty);
  assert.deepEqual(plenty.clock.timers, [12000, 6000, 12000]);

  // One millisecond less than 6 s left: no third call.
  const short = setup({ fail: 'http_error' }, { fail: 'http_error' }, { geminiCost: 7000, groqCost: 5001 });
  const result = await run(short);
  assert.equal(result.status, 503);
  assert.equal(short.gemini.calls.length, 1);
  assert.equal(short.groq.calls.length, 1);
  assert.deepEqual(short.logs.at(-1), { source: 'none', outcome: 'error', attempts: 2, ms: 12001 });
});

test('no third call after an unusable-photo answer: it is an answer, whichever provider gives it', async () => {
  const unusable: FakeBehaviour = {
    text: JSON.stringify({ photo_quality: { usable: false, reason: 'blurry' }, skin_type: 'oily', concerns: [{ type: 'acne', severity: 'mild', zones: ['chin'] }], referral_flag: true, summary: 'Should not survive. Really.' }),
  };
  // Gemini answers at once.
  const first = setup(unusable, { fail: 'http_error' });
  assert.deepEqual((await run(first)).body, QUALITY_FAIL('blurry'));
  assert.equal(first.gemini.calls.length + first.groq.calls.length, 1);
  // Gemini fails, Groq says unusable.
  const viaGroq = setup({ fail: 'http_error' }, unusable);
  assert.equal((await run(viaGroq)).status, 200);
  assert.equal(viaGroq.gemini.calls.length, 1);
  assert.equal(viaGroq.groq.calls.length, 1);
  // Gemini fails, Groq fails, the third call says unusable: that is the end.
  const third = setup({ sequence: [{ fail: 'http_error' }, unusable] }, { fail: 'http_error' });
  const result = await run(third);
  assert.deepEqual(result.body, QUALITY_FAIL('blurry'));
  assert.equal(third.gemini.calls.length, 2);
  assert.deepEqual(third.logs.at(-1), { source: 'gemini', outcome: 'unusable_photo', attempts: 3, ms: 0 });
});

test('no third call when Groq answered, however it answered', async () => {
  const s = setup({ fail: 'timeout' }, good);
  assert.equal((await run(s)).status, 200);
  assert.equal(s.gemini.calls.length, 1);
  assert.equal(s.groq.calls.length, 1);
});

test('the cap is taken once per call: three calls take three, and a cap of two stops the third', async () => {
  const three = setup({ sequence: [{ fail: 'http_error' }, good] }, { fail: 'http_error' }, { cap: 3 });
  assert.equal((await run(three)).status, 200);
  assert.equal(three.deps.budget.tryTake(), false, 'three calls used the whole cap of three');

  const two = setup({ sequence: [{ fail: 'http_error' }, good] }, { fail: 'http_error' }, { cap: 2 });
  const result = await run(two);
  assert.equal(result.status, 503);
  assert.equal((result.body.error as { code: string }).code, 'analysis_busy');
  assert.equal(two.gemini.calls.length, 1);
  assert.equal(two.groq.calls.length, 1);
  assert.deepEqual(two.logs.at(-1), { source: 'none', outcome: 'capped', attempts: 2, ms: 0 });
});

test('with one provider key the rule is unchanged: at most two attempts, never three', async () => {
  const geminiOnly = setup({ sequence: [{ fail: 'http_error' }, { fail: 'http_error' }, good] }, good, { groqEnabled: false });
  assert.equal((await run(geminiOnly)).status, 503);
  assert.equal(geminiOnly.gemini.calls.length, 2);
  const groqOnly = setup(good, { sequence: [invalid, invalid, good] }, { geminiEnabled: false });
  assert.equal((await run(groqOnly)).status, 503);
  assert.equal(groqOnly.groq.calls.length, 2);
});

test('hanging providers still end the route at 18 s with three calls: 12 s limit left after a fast failure and a 6 s Groq timeout', async () => {
  // Gemini fails at once, Groq hangs for 6 s, the third call (Gemini) hangs for the 12 s left.
  const s = setup({ sequence: [{ fail: 'http_error' }, { hang: true }] }, { hang: true });
  const result = await run(s);
  assert.equal(result.status, 503);
  assert.deepEqual(s.clock.timers, [12000, 6000, 12000]);
  assert.deepEqual(s.logs, [
    { provider: 'gemini', outcome: 'error', ms: 0 },
    { provider: 'groq', outcome: 'timeout', ms: 6000 },
    { provider: 'gemini', outcome: 'timeout', ms: 12000 },
    { source: 'none', outcome: 'timeout', attempts: 3, ms: 18000 },
  ]);
  assert.ok(((s.logs.at(-1) as Line).ms as number) <= ANALYZE_DEADLINE_MS);
  assert.ok(s.gemini.calls[1].signal.aborted);
});

test('both providers failing gives 503 analysis_unavailable with a fixed message and no invented analysis (NFR4.1)', async () => {
  const s = setup({ fail: 'http_error' }, { text: 'PROVIDERSECRET raw error text' });
  const result = await run(s);
  assert.equal(result.status, 503);
  assert.deepEqual(Object.keys(result.body), ['error']);
  const error = result.body.error as { code: string; message: string };
  assert.equal(error.code, 'analysis_unavailable');
  assert.equal(typeof error.message, 'string');
  assert.ok(error.message.length > 0);
  assert.equal(JSON.stringify(result).includes('PROVIDERSECRET'), false);
  assert.deepEqual(s.logs, [
    { provider: 'gemini', outcome: 'error', ms: 0 },
    { provider: 'groq', outcome: 'invalid', ms: 0 },
    { provider: 'gemini', outcome: 'error', ms: 0 },
    { source: 'none', outcome: 'error', attempts: 3, ms: 0 },
  ]);
});

test('a provider that throws is cut off like any failure: the safety net answers http_error', async () => {
  const s = setup({ throws: 'boom with secret' }, good);
  const result = await run(s);
  assert.equal(result.status, 200);
  assert.deepEqual(s.logs[0], { provider: 'gemini', outcome: 'error', ms: 0 });
});

// ---- unusable photo and summary (FR3.3, FR4) ----

test('an unusable photo gives the fixed quality-fail shape with 200 and no summary, from one attempt', async () => {
  for (const reason of ['too_dark', 'blurry', 'face_not_visible', 'multiple_faces', 'filter_detected']) {
    const noisy = JSON.stringify({
      photo_quality: { usable: false, reason },
      skin_type: 'oily',
      concerns: [{ type: 'acne', severity: 'mild', zones: ['chin'] }],
      referral_flag: true,
      summary: 'Should not survive. Really.',
    });
    const s = setup({ text: noisy }, good);
    const result = await run(s);
    assert.equal(result.status, 200, reason);
    assert.deepEqual(result.body, QUALITY_FAIL(reason), reason);
    assert.equal(s.gemini.calls.length, 1);
    assert.equal(s.groq.calls.length, 0);
    assert.deepEqual(s.logs, [{ source: 'gemini', outcome: 'unusable_photo', attempts: 1, ms: 0 }]);
  }
});

test('a usable filtered photo keeps its full result and its reason, from one attempt', async () => {
  const photoQuality = { usable: true, reason: 'filter_detected' };
  const s = setup({ text: modelAnswer({ photo_quality: photoQuality }) }, good);
  const result = await run(s);
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { ...JSON.parse(modelAnswer()), photo_quality: photoQuality });
  assert.equal(s.gemini.calls.length, 1);
  assert.equal(s.groq.calls.length, 0);
  assert.deepEqual(s.logs, [{ source: 'gemini', outcome: 'ok', attempts: 1, ms: 0 }]);
});

test('a failing summary is replaced by the template summary, with no extra call', async () => {
  const bad = ['This cream will cure your acne. Really.', 'One sentence only.', 'a'.repeat(700), '', 'You have rosacea. It is clear.'];
  for (const summary of bad) {
    const s = setup({ text: modelAnswer({ summary }) }, good);
    const result = await run(s);
    assert.equal(result.status, 200);
    assert.equal(result.body.summary, TEMPLATE_FOR_SPEC_EXAMPLE, summary.slice(0, 20));
    assert.equal(s.gemini.calls.length, 1);
    assert.equal(s.groq.calls.length, 0);
    assert.deepEqual(s.logs, [{ source: 'gemini', outcome: 'ok', attempts: 1, ms: 0 }]);
  }
  // A summary that names a zone the result does not have is replaced as well; a missing one too.
  const zone = setup({ text: modelAnswer({ summary: 'Your skin looks combination. Acne sits on the nose.' }) }, good);
  assert.equal((await run(zone)).body.summary, TEMPLATE_FOR_SPEC_EXAMPLE);
  const missing = setup({ text: JSON.stringify({ ...JSON.parse(modelAnswer()), summary: undefined }) }, good);
  assert.equal((await run(missing)).body.summary, TEMPLATE_FOR_SPEC_EXAMPLE);
});

// ---- kill switch, cap (NFR3) ----

test('the kill switch gives analysis_unavailable without a call', async () => {
  const s = setup(good, good, { disabled: true });
  const result = await run(s);
  assert.equal(result.status, 503);
  assert.equal((result.body.error as { code: string }).code, 'analysis_unavailable');
  assert.equal(s.gemini.calls.length + s.groq.calls.length, 0);
  assert.deepEqual(s.logs, [{ source: 'none', outcome: 'disabled', attempts: 0, ms: 0 }]);
});

test('no provider with a key behaves like the kill switch', async () => {
  const s = setup(good, good, { geminiEnabled: false, groqEnabled: false });
  const result = await run(s);
  assert.equal(result.status, 503);
  assert.equal((result.body.error as { code: string }).code, 'analysis_unavailable');
  assert.deepEqual(s.logs, [{ source: 'none', outcome: 'disabled', attempts: 0, ms: 0 }]);
});

test('the cap counts per provider call and then gives analysis_busy with no call (NFR3.1)', async () => {
  const s = setup(invalid, good, { cap: 2 });
  assert.equal((await run(s)).status, 200); // Gemini then Groq: two calls, the whole cap
  s.logs.length = 0;
  const busy = await run(s);
  assert.equal(busy.status, 503);
  assert.equal((busy.body.error as { code: string }).code, 'analysis_busy');
  assert.equal(s.gemini.calls.length, 1);
  assert.equal(s.groq.calls.length, 1);
  assert.deepEqual(s.logs, [{ source: 'none', outcome: 'capped', attempts: 0, ms: 0 }]);
});

test('a cap reached between two attempts stops the second one; a new UTC day starts again', async () => {
  const s = setup(invalid, good, { cap: 1 });
  const result = await run(s);
  assert.equal(result.status, 503);
  assert.equal((result.body.error as { code: string }).code, 'analysis_busy');
  assert.equal(s.groq.calls.length, 0);
  assert.deepEqual(s.logs, [
    { provider: 'gemini', outcome: 'invalid', ms: 0 },
    { source: 'none', outcome: 'capped', attempts: 1, ms: 0 },
  ]);
  s.clock.advance(24 * 60 * 60 * 1000);
  assert.equal((await run(s)).status, 503); // Gemini invalid again, but a call was allowed
  assert.equal(s.gemini.calls.length, 2);
});

// ---- deadlines (NFR1) ----

test('the whole route ends at 18 s: Gemini gets 12 s, Groq the 6 s that are left', async () => {
  assert.equal(ANALYZE_DEADLINE_MS, 18000);
  const s = setup({ hang: true }, { hang: true });
  const result = await run(s);
  assert.equal(result.status, 503);
  assert.deepEqual(s.clock.timers, [12000, 6000]);
  assert.deepEqual(s.logs, [
    { provider: 'gemini', outcome: 'timeout', ms: 12000 },
    { provider: 'groq', outcome: 'timeout', ms: 6000 },
    { source: 'none', outcome: 'timeout', attempts: 2, ms: 18000 },
  ]);
  assert.ok(s.gemini.calls[0].signal.aborted && s.groq.calls[0].signal.aborted);
});

test('a provider is limited by the time left from the handler start', async () => {
  const s = setup({ hang: true }, good);
  await run(s, { startedAt: s.clock.now() - 10000 }); // 8 s are left
  assert.deepEqual(s.clock.timers, [8000]);
  assert.equal(s.groq.calls.length, 0, 'nothing is left for Groq');

  const mid = setup({ fail: 'http_error' }, { hang: true }, { geminiCost: 13000 });
  await run(mid);
  assert.deepEqual(mid.clock.timers, [12000, 5000], 'Groq gets what is left, up to 6 s');
});

test('Groq is skipped when under 3 s are left', async () => {
  const s = setup({ fail: 'http_error' }, good, { geminiCost: 15500 });
  const result = await run(s);
  assert.equal(result.status, 503);
  assert.equal(s.groq.calls.length, 0);
  assert.deepEqual(s.logs, [
    { provider: 'gemini', outcome: 'error', ms: 15500 },
    { source: 'none', outcome: 'error', attempts: 1, ms: 15500 },
  ]);
  const enough = setup({ fail: 'http_error' }, good, { geminiCost: 14000 });
  assert.equal((await run(enough)).status, 200, '4 s left is enough');
});

// ---- logging (NFR5.1, NFR2.1) ----

test('log lines hold only the allowed fields and never the photo, its size, answer text or a key', async () => {
  const big = { ok: true as const, mimeType: 'image/jpeg' as const, bytes: new Uint8Array(1237).fill(7) };
  big.bytes.set([0xff, 0xd8, 0xff], 0);
  const scenarios: Setup[] = [
    setup({ text: modelAnswer({ summary: 'SECRETSUMMARY one. SECRETSUMMARY two.' }) }, good),
    setup(invalid, good),
    setup({ fail: 'http_error' }, { fail: 'timeout' }),
    setup({ hang: true }, { hang: true }),
    setup(good, good, { disabled: true }),
    setup({ text: JSON.stringify({ photo_quality: { usable: false, reason: 'blurry' }, summary: 'SECRETSUMMARY.' }) }, good),
  ];
  for (const s of scenarios) {
    await run(s, { photo: big });
    assertLogShape(s.logs);
    const text = JSON.stringify(s.logs);
    for (const forbidden of ['1237', 'SECRETSUMMARY', 'base64', 'combination', 'acne', '/9j/', 'key', 'ip', 'header']) {
      assert.equal(text.includes(forbidden), false, `${forbidden} in ${text}`);
    }
  }
});

// ---- refused requests and unexpected errors (FR1.4, NFR4.2) ----

test('an unusable upload answers 400 or 413 with a fixed error, calls nothing and logs refused', async () => {
  const cases: Array<[Photo, number, string]> = [
    [{ ok: false, error: 'invalid_photo' }, 400, 'invalid_photo'],
    [{ ok: false, error: 'payload_too_large' }, 413, 'payload_too_large'],
  ];
  for (const [input, status, code] of cases) {
    const s = setup(good, good);
    const result = await run(s, { photo: input });
    assert.equal(result.status, status, code);
    assert.deepEqual(Object.keys(result.body), ['error']);
    const error = result.body.error as { code: string; message: string };
    assert.equal(error.code, code);
    assert.ok(error.message.length > 0);
    assert.equal(s.gemini.calls.length + s.groq.calls.length, 0);
    assert.deepEqual(s.logs, [{ source: 'none', outcome: 'refused', attempts: 0, ms: 0 }]);
  }
});

test('an exception inside gives 500 internal_error with no details, and one error log line', async () => {
  const s = setup(good, good);
  s.deps.budget = {
    isDisabled: () => false,
    tryTake: () => {
      throw new Error('INTERNALSECRET stack detail');
    },
  };
  const result = await run(s);
  assert.equal(result.status, 500);
  const error = result.body.error as { code: string; message: string };
  assert.equal(error.code, 'internal_error');
  assert.equal(JSON.stringify(result).includes('INTERNALSECRET'), false);
  assert.deepEqual(s.logs, [{ source: 'none', outcome: 'error', attempts: 0, ms: 0 }]);

  // A failing logger must not turn the 500 into a crash.
  const loud = setup(good, good);
  loud.deps.budget = s.deps.budget;
  loud.deps.log = () => {
    throw new Error('log failed');
  };
  assert.equal((await run(loud)).status, 500);
});
