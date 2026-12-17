import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRecommendDeps, handleRecommend } from '../lib/recommendService.ts';
import { createBudget } from '../lib/llm/budget.ts';
import { createWhyCache } from '../lib/llm/cache.ts';
import { templateSentence } from '../lib/recommendWhy.ts';
import { candidates, pickByStep } from '../lib/recommend.ts';
import { toIngredientId } from '../lib/ingredientMap.ts';
import type { Catalogue, CatalogueProduct, PriceTier } from '../lib/catalogue.ts';
import type { RecommendDeps } from '../lib/recommendService.ts';
import { fakeClock, fakeFetch, fakeProvider, jsonResponse, type FakeBehaviour } from './recommendFakes.ts';

const catalogue = JSON.parse(readFileSync('data/catalogue.json', 'utf8')) as Catalogue;

const rawAnalysis = {
  skin_type: 'oily',
  concerns: [{ type: 'acne', severity: 'moderate', zones: ['chin'] }],
  sensitivity_flags: ['none'],
  summary: 'zq-secret-summary',
  referral_flag: false,
  confidence: 'high',
};
const cleanAnalysis = {
  skin_type: 'oily' as const,
  concerns: [{ type: 'acne' as const, severity: 'moderate' as const, zones: ['chin' as const] }],
  sensitivity_flags: ['none' as const],
  summary: 'zq-secret-summary' as string | null,
};

/** What B3 picks for the analysis above: the expected products, in order. */
function expectedProducts(tier?: PriceTier) {
  return pickByStep(candidates(cleanAnalysis, catalogue), cleanAnalysis, tier ? { budgetTier: tier } : undefined);
}

const byId = (id: string): CatalogueProduct => {
  const found = catalogue.find((p) => p.id === id);
  assert.ok(found, id);
  return found;
};

/** A valid AI sentence for a catalogue product, naming only its own first key ingredient. */
function aiSentence(id: string): string {
  const product = byId(id);
  return `${product.key_ingredients[0].replace(/_/g, ' ')} gives this ${product.step} a fresh feel.`;
}
const isAi = (why: string) => why.endsWith(' a fresh feel.');

type Line = Record<string, unknown>;

function body(over: Record<string, unknown> = {}, analysis: unknown = rawAnalysis) {
  return { ok: true as const, text: JSON.stringify({ analysis, ...over }) };
}

interface Setup {
  deps: RecommendDeps;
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
    cache?: ReturnType<typeof createWhyCache>;
    budget?: ReturnType<typeof createBudget>;
    geminiEnabled?: boolean;
    groqEnabled?: boolean;
  } = {},
): Setup {
  const clock = fakeClock();
  const logs: Line[] = [];
  const g = fakeProvider('gemini', gemini, {
    cost: options.geminiCost, advance: clock.advance, enabled: options.geminiEnabled,
  });
  const q = fakeProvider('groq', groq, {
    cost: options.groqCost, advance: clock.advance, enabled: options.groqEnabled,
  });
  const deps: RecommendDeps = {
    providers: [g, q],
    catalogue,
    cache: options.cache ?? createWhyCache({ now: clock.now }),
    budget: options.budget ?? createBudget({ cap: options.cap ?? 300, disabled: options.disabled ?? false, now: clock.now }),
    maxOutputTokens: 600,
    now: clock.now,
    setTimer: clock.setTimer,
    log: (line) => logs.push({ ...line }),
  };
  return { deps, clock, logs, gemini: g, groq: q };
}

const writer = (id: string) => aiSentence(id);

async function run(s: Setup, input: { body?: ReturnType<typeof body> | { ok: false; error: 'too_large' | 'aborted' }; startedAt?: number } = {}) {
  const result = await handleRecommend(
    { body: input.body ?? body(), startedAt: input.startedAt ?? s.clock.now() },
    s.deps,
  );
  return result as { status: number; body: Record<string, unknown> };
}

function whys(result: { body: Record<string, unknown> }): Record<string, string> {
  const products = result.body.products as { id: string; why: string }[];
  return Object.fromEntries(products.map((p) => [p.id, p.why]));
}

const SOURCES = ['gemini', 'groq', 'template', 'cache', 'none'];
const OUTCOMES = ['ok', 'timeout', 'error', 'truncated', 'cache', 'disabled', 'capped'];

/** Every line has exactly the allowed fields and values; the last line is the one summary. */
function assertLogShape(lines: Line[]): void {
  assert.ok(lines.length >= 1);
  lines.forEach((line, index) => {
    if (index < lines.length - 1) {
      assert.deepEqual(Object.keys(line).sort(), ['ms', 'outcome', 'provider']);
      assert.ok(['gemini', 'groq'].includes(line.provider as string));
      assert.ok(['timeout', 'error', 'truncated'].includes(line.outcome as string));
    } else {
      assert.deepEqual(Object.keys(line).sort(), ['ms', 'outcome', 'source']);
      assert.ok(SOURCES.includes(line.source as string));
      assert.ok(OUTCOMES.includes(line.outcome as string));
    }
    assert.equal(typeof line.ms, 'number');
    assert.ok((line.ms as number) >= 0);
  });
}

// ---- refused requests (FR1.3, FR2.x, NFR3.5) ----

test('refused requests answer with a fixed error shape, call nothing and log nothing', async () => {
  const cases: Array<[Parameters<typeof run>[1], number, string]> = [
    [{ body: { ok: true, text: '{not json' } }, 400, 'invalid_json'],
    [{ body: { ok: false, error: 'aborted' } }, 400, 'invalid_json'],
    [{ body: { ok: false, error: 'too_large' } }, 413, 'payload_too_large'],
    [{ body: body({}, { skin_type: 'SECRETVALUE' }) }, 400, 'invalid_analysis'],
    [{ body: body({}, null) }, 400, 'invalid_analysis'],
    [{ body: body({ budget_tier: 'gold' }) }, 400, 'invalid_budget_tier'],
  ];
  for (const [input, status, code] of cases) {
    const s = setup({ writer }, { writer });
    const result = await run(s, input);
    assert.equal(result.status, status, code);
    const error = result.body.error as { code: string; message: string };
    assert.deepEqual(Object.keys(result.body), ['error']);
    assert.equal(error.code, code);
    assert.equal(typeof error.message, 'string');
    assert.ok(error.message.length > 0);
    assert.equal(JSON.stringify(result.body).includes('SECRETVALUE'), false);
    assert.deepEqual(s.logs, []);
    assert.equal(s.gemini.calls.length + s.groq.calls.length, 0);
  }
});

// ---- the products (FR1.2, FR3.x) ----

test('a good request answers 200 with B3\'s products, in order, plus why and outside_budget', async () => {
  const s = setup({ writer }, { writer });
  const result = await run(s);
  assert.equal(result.status, 200);
  assert.deepEqual(Object.keys(result.body), ['products']);
  const products = result.body.products as Record<string, unknown>[];
  const expected = expectedProducts();
  assert.ok(expected.length >= 3);
  assert.deepEqual(products.map((p) => p.id), expected.map((p) => p.id));
  products.forEach((p, i) => {
    assert.deepEqual({ ...p, why: undefined }, { ...expected[i], why: undefined });
    assert.equal(typeof p.why, 'string');
    assert.equal(typeof p.outside_budget, 'boolean');
  });
});

test('a budget tier reaches B3 and sets outside_budget', async () => {
  const s = setup({ writer }, { writer });
  const result = await run(s, { body: body({ budget_tier: 'premium' }) });
  const expected = expectedProducts('premium');
  const products = result.body.products as { id: string; outside_budget: boolean }[];
  assert.deepEqual(products.map((p) => p.id), expected.map((p) => p.id));
  assert.deepEqual(products.map((p) => p.outside_budget), expected.map((p) => p.outside_budget));
  assert.ok(products.some((p) => p.outside_budget), 'premium has a step that falls back to another tier');
});

test('which products come back never depends on the provider', async () => {
  const expectedIds = expectedProducts().map((p) => p.id);
  const scenarios: Array<[string, Setup]> = [
    ['gemini ok', setup({ writer }, { writer })],
    ['extra and missing ids', setup({ answer: { zzz: 'An extra product is fine.', [expectedIds[0]]: aiSentence(expectedIds[0]) } }, { writer })],
    ['both fail', setup({ fail: 'http_error' }, { fail: 'timeout' })],
    ['disabled', setup({ writer }, { writer }, { disabled: true })],
  ];
  for (const [label, s] of scenarios) {
    const ids = ((await run(s)).body.products as { id: string }[]).map((p) => p.id);
    assert.deepEqual(ids, expectedIds, label);
  }
});

test('no concerns still gets a basic routine; no safe product gives an empty list without a call', async () => {
  const none = setup({ writer }, { writer });
  const result = await run(none, { body: body({}, { skin_type: 'dry', concerns: [] }) });
  const dry = { skin_type: 'dry' as const, concerns: [], sensitivity_flags: [] };
  const expected = pickByStep(candidates(dry, catalogue), dry).map((p) => p.id);
  const got = result.body.products as { id: string; step: string }[];
  assert.deepEqual(got.map((p) => p.id), expected);
  for (const step of ['cleanser', 'moisturiser', 'sunscreen']) {
    assert.ok(got.some((p) => p.step === step), step);
  }

  const empty = setup({ writer }, { writer });
  empty.deps.catalogue = [];
  const emptyResult = await run(empty);
  assert.deepEqual(emptyResult, { status: 200, body: { products: [] } });
  assert.equal(empty.gemini.calls.length + empty.groq.calls.length, 0);
});

// ---- providers (FR4.1, FR5.2, FR5.7, NFR5.1) ----

test('Gemini answers well: one call, its sentences, one summary line, and the answer is cached', async () => {
  const s = setup({ writer }, { writer });
  const result = await run(s);
  const expectedIds = expectedProducts().map((p) => p.id);
  assert.equal(s.gemini.calls.length, 1);
  assert.equal(s.groq.calls.length, 0);
  assert.deepEqual(whys(result), Object.fromEntries(expectedIds.map((id) => [id, aiSentence(id)])));
  assert.deepEqual(s.logs, [{ source: 'gemini', outcome: 'ok', ms: 0 }]);
  const request = s.gemini.calls[0];
  assert.equal(request.maxOutputTokens, 600);
  assert.ok(/JSON/.test(request.system + request.user));
  assert.ok(request.signal instanceof AbortSignal);
  for (const id of expectedIds) assert.ok(request.user.includes(`"id":"${id}"`));
  assert.equal((s.deps.cache as ReturnType<typeof createWhyCache>).size(), 1);
});

test('Gemini fails, Groq answers: one failed-attempt line, then the summary from Groq', async () => {
  const s = setup({ fail: 'timeout' }, { writer });
  const result = await run(s);
  assert.deepEqual(s.logs, [
    { provider: 'gemini', outcome: 'timeout', ms: 0 },
    { source: 'groq', outcome: 'ok', ms: 0 },
  ]);
  assert.ok(Object.values(whys(result)).every(isAi));
  assert.equal(s.gemini.calls.length, 1);
  assert.equal(s.groq.calls.length, 1);
  assertLogShape(s.logs);
});

test('both fail: template sentences, status 200, one call each, nothing cached', async () => {
  const s = setup({ fail: 'http_error' }, { fail: 'refused' });
  const result = await run(s);
  assert.equal(result.status, 200);
  assert.equal(s.gemini.calls.length, 1);
  assert.equal(s.groq.calls.length, 1);
  assert.deepEqual(s.logs, [
    { provider: 'gemini', outcome: 'error', ms: 0 },
    { provider: 'groq', outcome: 'error', ms: 0 },
    { source: 'template', outcome: 'error', ms: 0 },
  ]);
  for (const product of expectedProducts()) {
    assert.equal(whys(result)[product.id], templateSentence(product, cleanAnalysis));
  }
  assert.equal((s.deps.cache as ReturnType<typeof createWhyCache>).size(), 0);
  assertLogShape(s.logs);
});

test('a cut-off answer is logged as truncated and the next provider is tried', async () => {
  const s = setup({ fail: 'truncated' }, { writer });
  await run(s);
  assert.deepEqual(s.logs[0], { provider: 'gemini', outcome: 'truncated', ms: 0 });
  assert.equal(s.groq.calls.length, 1);
});

test('a half-valid answer keeps its valid sentences, uses the template for the rest, and is not cached', async () => {
  const ids = expectedProducts().map((p) => p.id);
  const bad = ids[0];
  const s = setup({ writer: (id) => (id === bad ? 'This serum cures everything.' : aiSentence(id)) }, { writer });
  const result = await run(s);
  const out = whys(result);
  assert.equal(out[bad], templateSentence(byId(bad), cleanAnalysis));
  for (const id of ids.slice(1)) assert.equal(out[id], aiSentence(id));
  assert.equal(s.groq.calls.length, 0, 'no second provider call');
  assert.deepEqual(s.logs, [{ source: 'gemini', outcome: 'ok', ms: 0 }]);
  assert.equal((s.deps.cache as ReturnType<typeof createWhyCache>).size(), 0);
});

test('an answer with no valid sentence counts as a failure of that provider', async () => {
  const s = setup({ text: '{"why":{}}' }, { writer });
  const result = await run(s);
  assert.deepEqual(s.logs, [
    { provider: 'gemini', outcome: 'error', ms: 0 },
    { source: 'groq', outcome: 'ok', ms: 0 },
  ]);
  assert.ok(Object.values(whys(result)).every(isAi));
  const unreadable = setup({ text: 'not json at all' }, { fail: 'timeout' });
  await run(unreadable);
  assert.equal(unreadable.logs.length, 3);
});

// ---- cache (NFR5.6, NFR5.11, NFR5.12) ----

test('a complete AI answer is served from the cache next time; another tier is a miss', async () => {
  const s = setup({ writer }, { writer });
  const first = await run(s);
  const second = await run(s);
  assert.equal(s.gemini.calls.length, 1);
  assert.deepEqual(whys(second), whys(first));
  assert.deepEqual(s.logs.slice(-1), [{ source: 'cache', outcome: 'cache', ms: 0 }]);
  await run(s, { body: body({ budget_tier: 'mid' }) });
  assert.equal(s.gemini.calls.length, 2);
  // A different analysis is a miss too.
  await run(s, { body: body({}, { ...rawAnalysis, skin_type: 'dry' }) });
  assert.equal(s.gemini.calls.length, 3);
});

// ---- allergies (FR3.3) ----

test('allergies: a flagged ingredient is never in an answer, and the picks match B3 with the same allergies', async () => {
  const s = setup({ fail: 'http_error' }, { fail: 'http_error' });
  const before = (await run(s)).body.products as { id: string; all_ingredients: string[] }[];
  const flagged = toIngredientId(before.flatMap((p) => p.all_ingredients).find((n) => toIngredientId(n) === 'salicylic_acid') ?? '');
  assert.equal(flagged, 'salicylic_acid', 'the default oily acne picks use salicylic acid');
  const after = (await run(s, { body: body({ allergies: ['salicylic_acid'] }) })).body.products as typeof before;
  assert.ok(after.length >= 3);
  for (const p of after) assert.ok(!p.all_ingredients.map(toIngredientId).includes('salicylic_acid'), p.id);
  assert.deepEqual(
    after.map((p) => p.id),
    pickByStep(candidates(cleanAnalysis, catalogue, undefined, ['salicylic_acid']), cleanAnalysis).map((p) => p.id),
  );
});

test('allergies: different allergies never share a cache entry, equal ones do', async () => {
  const s = setup({ writer }, { writer });
  await run(s);
  assert.equal(s.gemini.calls.length, 1);
  // kojic acid is not in the picked products, so the picks are the same; only the key differs.
  await run(s, { body: body({ allergies: ['kojic_acid'] }) });
  assert.equal(s.gemini.calls.length, 2);
  await run(s, { body: body({ allergies: ['kojic_acid'] }) });
  assert.equal(s.gemini.calls.length, 2);
  await run(s, { body: body({ allergies: ['kojic_acid', 'alpha_arbutin'] }) });
  assert.equal(s.gemini.calls.length, 3);
});

test('allergies are not sent to the model and are not in its prompt', async () => {
  const s = setup({ writer }, { writer });
  await run(s, { body: body({ allergies: ['kojic_acid', 'fragrance'] }) });
  assert.ok(s.gemini.calls.length >= 1);
  for (const call of s.gemini.calls) {
    const text = `${call.system}\n${call.user}`;
    for (const word of ['kojic', 'allerg', 'fragrance']) {
      assert.equal(text.toLowerCase().includes(word), false, word);
    }
  }
});

test('a changed summary or changed zones is a cache miss (R-05 of the design review)', async () => {
  const s = setup({ writer }, { writer });
  await run(s, { body: body({}, { ...rawAnalysis, summary: 'First summary' }) });
  await run(s, { body: body({}, { ...rawAnalysis, summary: 'First summary' }) });
  assert.equal(s.gemini.calls.length, 1);
  await run(s, { body: body({}, { ...rawAnalysis, summary: 'Another summary' }) });
  assert.equal(s.gemini.calls.length, 2);
  const withZones = {
    ...rawAnalysis,
    concerns: [{ type: 'acne', severity: 'moderate', zones: ['chin'] }],
  };
  const otherZones = {
    ...rawAnalysis,
    concerns: [{ type: 'acne', severity: 'moderate', zones: ['forehead'] }],
  };
  await run(s, { body: body({}, withZones) });
  await run(s, { body: body({}, otherZones) });
  assert.equal(s.gemini.calls.length, 4);
});

test('equal analyses written in a different order share one cache entry', async () => {
  const s = setup({ writer }, { writer });
  const a = { ...rawAnalysis, concerns: [
    { type: 'acne', severity: 'moderate', zones: ['chin', 'nose'] },
    { type: 'redness', severity: 'mild', zones: [] },
  ] };
  const b = { ...rawAnalysis, concerns: [
    { type: 'redness', severity: 'mild', zones: [] },
    { type: 'acne', severity: 'moderate', zones: ['nose', 'chin'] },
  ] };
  await run(s, { body: body({}, a) });
  await run(s, { body: body({}, b) });
  assert.equal(s.gemini.calls.length, 1);
});

test('a mixed answer and a template-only answer are never cached', async () => {
  const ids = expectedProducts().map((p) => p.id);
  const mixed = setup({ writer: (id) => (id === ids[0] ? 'Treats acne.' : aiSentence(id)) }, { writer });
  await run(mixed);
  await run(mixed);
  assert.equal(mixed.gemini.calls.length, 2);

  const templateOnly = setup({ fail: 'http_error' }, { fail: 'http_error' });
  await run(templateOnly);
  await run(templateOnly);
  assert.equal(templateOnly.gemini.calls.length, 2);
  assert.equal(templateOnly.groq.calls.length, 2);
});

test('the cache is checked before the kill switch and the cap, and a hit takes nothing from the cap', async () => {
  const first = setup({ writer }, { writer });
  const cached = await run(first);
  const cache = first.deps.cache;

  const killed = setup({ writer }, { writer }, { cache, disabled: true });
  const hit = await run(killed);
  assert.deepEqual(whys(hit), whys(cached));
  assert.deepEqual(killed.logs, [{ source: 'cache', outcome: 'cache', ms: 0 }]);
  assert.equal(killed.gemini.calls.length + killed.groq.calls.length, 0);

  const clock = fakeClock();
  const budget = createBudget({ cap: 1, disabled: false, now: clock.now });
  const capped = setup({ writer }, { writer }, { cache, budget });
  await run(capped);
  assert.equal(budget.tryTake(), true, 'the cap is untouched by a cache hit');
});

// ---- kill switch and cap (FR6, NFR5.4, NFR5.5) ----

test('the kill switch uses the template and makes no call', async () => {
  const s = setup({ writer }, { writer }, { disabled: true });
  const result = await run(s);
  assert.equal(result.status, 200);
  assert.equal(s.gemini.calls.length + s.groq.calls.length, 0);
  assert.deepEqual(s.logs, [{ source: 'template', outcome: 'disabled', ms: 0 }]);
  assert.ok(Object.values(whys(result)).every((w) => !isAi(w)));
});

test('a spent daily cap uses the template and makes no call', async () => {
  const clock = fakeClock();
  const budget = createBudget({ cap: 1, disabled: false, now: clock.now });
  assert.equal(budget.tryTake(), true);
  const s = setup({ writer }, { writer }, { budget });
  const result = await run(s);
  assert.equal(result.status, 200);
  assert.equal(s.gemini.calls.length + s.groq.calls.length, 0);
  assert.deepEqual(s.logs, [{ source: 'template', outcome: 'capped', ms: 0 }]);
});

test('the cap can run out between the two providers; only real calls are counted', async () => {
  const s = setup({ fail: 'http_error' }, { writer }, { cap: 1 });
  const result = await run(s);
  assert.equal(s.gemini.calls.length, 1);
  assert.equal(s.groq.calls.length, 0);
  assert.deepEqual(s.logs, [
    { provider: 'gemini', outcome: 'error', ms: 0 },
    { source: 'template', outcome: 'capped', ms: 0 },
  ]);
  assert.equal(result.status, 200);

  // A provider without a key is skipped and takes nothing.
  const clock = fakeClock();
  const budget = createBudget({ cap: 1, disabled: false, now: clock.now });
  const noKeys = setup({ writer }, { writer }, { budget, geminiEnabled: false, groqEnabled: false });
  const answer = await run(noKeys);
  assert.equal(answer.status, 200);
  assert.equal(noKeys.gemini.calls.length + noKeys.groq.calls.length, 0);
  assert.deepEqual(noKeys.logs, [{ source: 'template', outcome: 'disabled', ms: 0 }]);
  assert.equal(budget.tryTake(), true);
});

// ---- deadline (FR5.2, NFR1.x) ----

test('both providers hanging: Gemini gets 5800, Groq the 700 left, both aborted, and the answer comes at the deadline', async () => {
  const s = setup({ hang: true }, { hang: true });
  const result = await run(s);
  assert.equal(result.status, 200);
  assert.deepEqual(s.clock.timers, [5800, 700]);
  assert.equal(s.gemini.calls.length, 1);
  assert.equal(s.groq.calls.length, 1);
  assert.equal(s.gemini.calls[0].signal.aborted, true);
  assert.equal(s.groq.calls[0].signal.aborted, true);
  assert.deepEqual(s.logs, [
    { provider: 'gemini', outcome: 'timeout', ms: 5800 },
    { provider: 'groq', outcome: 'timeout', ms: 700 },
    { source: 'template', outcome: 'error', ms: 6500 },
  ]);
  assert.ok((s.logs[2].ms as number) <= 6500);
  assert.equal(products(result).length, expectedProducts().length);
});

// FR1.1: Gemini gets up to 5.8 s
test('a Gemini answer at 5.5 s is accepted and Groq is never called', async () => {
  const s = setup({ writer }, { writer }, { geminiCost: 5500 });
  const result = await run(s);
  assert.equal(s.gemini.calls.length, 1);
  assert.equal(s.groq.calls.length, 0);
  assert.ok(Object.values(whys(result)).every(isAi));
  assert.deepEqual(s.logs, [{ source: 'gemini', outcome: 'ok', ms: 5500 }]);
  assert.deepEqual(s.clock.timers, [5800], 'the call limit is 5800 ms');
});

// FR1.1, FR1.4: a Gemini that takes longer than 5.8 s times out and Groq answers with the time left
test('a Gemini slower than 5.8 s times out and Groq answers with the time left', async () => {
  const s = setup({ hang: true }, { writer });
  const result = await run(s);
  // Groq is given the 700 ms left of the 6500 ms deadline (below its own 1500 ms limit).
  assert.deepEqual(s.clock.timers, [5800, 700]);
  assert.equal(s.gemini.calls[0].signal.aborted, true);
  assert.equal(s.groq.calls[0].signal.aborted, false, 'Groq answered before its timer');
  assert.equal(s.groq.calls.length, 1);
  assert.ok(Object.values(whys(result)).every(isAi));
  assert.deepEqual(s.logs, [
    { provider: 'gemini', outcome: 'timeout', ms: 5800 },
    { source: 'groq', outcome: 'ok', ms: 5800 },
  ]);
});

// FR1.4: an instant failure does not wait for the Gemini limit
test('an immediate Gemini failure reaches Groq without the clock advancing 5.8 s', async () => {
  const s = setup({ fail: 'http_error' }, { writer });
  const result = await run(s);
  assert.equal(s.groq.calls.length, 1);
  // Both timers were set (5800 for Gemini, 1500 for Groq) but cancelled: the clock never moved.
  assert.deepEqual(s.clock.timers, [5800, 1500]);
  assert.equal(s.clock.now() - Date.UTC(2026, 11, 16, 10, 0, 0), 0);
  assert.ok(Object.values(whys(result)).every(isAi));
  assert.deepEqual(s.logs, [
    { provider: 'gemini', outcome: 'error', ms: 0 },
    { source: 'groq', outcome: 'ok', ms: 0 },
  ]);
});

// FR1.2: Groq is only a backup
test('when Gemini answers, Groq is never called', async () => {
  const s = setup({ writer }, { writer });
  await run(s);
  assert.equal(s.gemini.calls.length, 1);
  assert.equal(s.groq.calls.length, 0);
});

function products(result: { body: Record<string, unknown> }) {
  return result.body.products as { id: string; why: string }[];
}

test('the deadline starts when the handler starts, not when the service does', async () => {
  const a = setup({ hang: true }, { hang: true });
  await run(a, { startedAt: a.clock.now() - 1000 });
  // 5500 ms were left: Gemini takes them all (under its 5800 limit), so Groq is skipped.
  assert.deepEqual(a.clock.timers, [5500]);
  assert.equal(a.groq.calls.length, 0);

  const b = setup({ hang: true }, { hang: true });
  const result = await run(b, { startedAt: b.clock.now() - 5000 });
  assert.deepEqual(b.clock.timers, [1500]);
  assert.equal(b.groq.calls.length, 0, 'Groq is skipped with under 500 ms left');
  assert.deepEqual(b.logs, [
    { provider: 'gemini', outcome: 'timeout', ms: 1500 },
    { source: 'template', outcome: 'error', ms: 6500 },
  ]);
  assert.equal(result.status, 200);

  const late = setup({ writer }, { writer });
  const lateResult = await run(late, { startedAt: late.clock.now() - 6500 });
  assert.equal(late.gemini.calls.length + late.groq.calls.length, 0, 'no time left means no call');
  assert.equal(lateResult.status, 200);
});

test('Groq is skipped under 500 ms left and gets at most the time left', async () => {
  const skipped = setup({ fail: 'http_error' }, { writer }, { geminiCost: 6100 });
  const result = await run(skipped);
  assert.equal(skipped.groq.calls.length, 0);
  assert.deepEqual(skipped.logs, [
    { provider: 'gemini', outcome: 'error', ms: 6100 },
    { source: 'template', outcome: 'error', ms: 6100 },
  ]);
  assert.equal(result.status, 200);

  const exact = setup({ fail: 'http_error' }, { hang: true }, { geminiCost: 6000 });
  await run(exact);
  assert.equal(exact.groq.calls.length, 1);
  assert.deepEqual(exact.clock.timers, [5800, 500]);
});

// ---- safety net, privacy and logging (NFR3.5, NFR3.8, NFR4.3, NFR2.3) ----

test('an exception inside answers 500 internal_error and logs source none, outcome error', async () => {
  const s = setup({ writer }, { writer });
  (s.deps as { catalogue: unknown }).catalogue = null;
  const result = await run(s);
  assert.equal(result.status, 500);
  assert.deepEqual(Object.keys(result.body), ['error']);
  assert.equal((result.body.error as { code: string }).code, 'internal_error');
  assert.deepEqual(s.logs, [{ source: 'none', outcome: 'error', ms: 0 }]);
});

test('no key, IP value or analysis text reaches a response or a log line', async () => {
  const leaky = 'sk-live-should-never-appear';
  const s = setup({ throws: `provider echoed ${leaky}` }, { fail: 'bad_json' });
  const input = body({ ip: '203.0.113.9', 'x-forwarded-for': '203.0.113.9' });
  const result = await run(s, { body: input });
  const everything = JSON.stringify([result, s.logs]);
  for (const secret of [leaky, '203.0.113.9', 'zq-secret-summary']) {
    assert.equal(everything.includes(secret), false, secret);
  }
  assertLogShape(s.logs);
  assert.deepEqual(s.logs[0], { provider: 'gemini', outcome: 'error', ms: 0 });
});

test('the log lines of every case use only the allowed fields and values', async () => {
  const ids = expectedProducts().map((p) => p.id);
  const runs: Setup[] = [
    setup({ writer }, { writer }),
    setup({ fail: 'timeout' }, { writer }),
    setup({ fail: 'truncated' }, { fail: 'refused' }),
    setup({ hang: true }, { hang: true }),
    setup({ writer }, { writer }, { disabled: true }),
    setup({ writer: (id) => (id === ids[0] ? 'Heals acne.' : aiSentence(id)) }, { writer }),
  ];
  for (const s of runs) {
    await run(s);
    assertLogShape(s.logs);
  }
});

// ---- wiring with the real adapters (FR5.3, FR5.6) ----

test('createRecommendDeps wires Gemini then Groq from the environment and a fake fetch', async () => {
  const clock = fakeClock();
  const logs: Line[] = [];
  const f = fakeFetch((call) => {
    if (call.url.startsWith('https://generativelanguage.googleapis.com/')) {
      const contents = call.body.contents as { parts: { text: string }[] }[];
      const line = /^Products: (.*)$/m.exec(contents[0].parts[0].text)?.[1] ?? '[]';
      const ids = (JSON.parse(line) as { id: string }[]).map((p) => p.id);
      const text = JSON.stringify({ why: Object.fromEntries(ids.map((id) => [id, aiSentence(id)])) });
      return jsonResponse({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }] });
    }
    return jsonResponse({}, 500);
  });
  const deps = createRecommendDeps({
    env: { GEMINI_API_KEY: 'g-key-123', GROQ_API_KEY: 'q-key-456' },
    catalogue,
    fetchImpl: f.fetch,
    now: clock.now,
    setTimer: clock.setTimer,
    log: (line) => logs.push({ ...line }),
  });
  assert.deepEqual(deps.providers.map((p) => p.name), ['gemini', 'groq']);
  const result = (await handleRecommend({ body: body(), startedAt: clock.now() }, deps)) as {
    status: number; body: Record<string, unknown>;
  };
  assert.equal(result.status, 200);
  assert.ok(products(result).every((p) => isAi(p.why)));
  assert.equal(f.calls.length, 1);
  assert.deepEqual(logs, [{ source: 'gemini', outcome: 'ok', ms: 0 }]);
  assert.equal(JSON.stringify([result, logs]).includes('g-key-123'), false);

  // Kill switch from the environment: no fetch at all.
  const off = createRecommendDeps({
    env: { GEMINI_API_KEY: 'g-key-123', GROQ_API_KEY: 'q-key-456', LLM_DISABLED: '1' },
    catalogue,
    fetchImpl: f.fetch,
    now: clock.now,
    setTimer: clock.setTimer,
    log: () => {},
  });
  await handleRecommend({ body: body(), startedAt: clock.now() }, off);
  assert.equal(f.calls.length, 1);
});
