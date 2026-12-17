import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readLlmConfig } from '../lib/llm/config.ts';
import { createBudget } from '../lib/llm/budget.ts';
import {
  CACHE_MAX_ENTRIES,
  CACHE_TTL_MS,
  createWhyCache,
  makeCacheKey,
} from '../lib/llm/cache.ts';

// ---- config (FR5.3, FR6.x, NFR5.2, NFR5.4, NFR5.5, A-config) ----

test('config: keys and models come only from the env object passed in', () => {
  const config = readLlmConfig({
    GEMINI_API_KEY: 'g-key',
    GROQ_API_KEY: 'q-key',
    GEMINI_MODEL: 'gemini-custom',
    GROQ_MODEL: 'groq/custom',
  });
  assert.equal(config.geminiKey, 'g-key');
  assert.equal(config.groqKey, 'q-key');
  assert.equal(config.geminiModel, 'gemini-custom');
  assert.equal(config.groqModel, 'groq/custom');
});

test('config: defaults for models, token cap, daily cap and kill switch', () => {
  const config = readLlmConfig({});
  assert.equal(config.geminiModel, 'gemini-3.8-flash');
  assert.equal(config.groqModel, 'qwen/qwen3.8-27b');
  assert.equal(config.maxOutputTokens, 600);
  assert.equal(config.dailyCallCap, 1000); // demo-sized default (FR4.1)
  assert.equal(config.analyzeDailyCap, 400); // demo-sized default (FR4.1)
  assert.equal(config.disabled, false);
});

test('config: a missing, empty or blank key switches that provider off', () => {
  assert.equal(readLlmConfig({}).geminiKey, null);
  assert.equal(readLlmConfig({ GEMINI_API_KEY: '' }).geminiKey, null);
  assert.equal(readLlmConfig({ GROQ_API_KEY: '   ' }).groqKey, null);
  assert.equal(readLlmConfig({ GEMINI_MODEL: '  ' }).geminiModel, 'gemini-3.8-flash');
});

test('config: LLM_MAX_OUTPUT_TOKENS accepts 200 to 1200, otherwise the default 600', () => {
  for (const [value, expected] of [
    ['200', 200], ['1200', 1200], ['900', 900],
    ['199', 600], ['1201', 600], ['abc', 600], ['', 600], ['600.5', 600], ['-300', 600], ['1e3', 600],
  ] as const) {
    assert.equal(readLlmConfig({ LLM_MAX_OUTPUT_TOKENS: value }).maxOutputTokens, expected, value);
  }
});

test('config: LLM_ANALYZE_DAILY_CAP is a whole number from 1, otherwise the default 400 (NFR3.1, FR4.1)', () => {
  assert.equal(readLlmConfig({}).analyzeDailyCap, 400);
  for (const [value, expected] of [
    ['1', 1], ['150', 150], ['5000', 5000],
    ['0', 400], ['-3', 400], ['2.5', 400], ['x', 400], ['', 400], [' ', 400],
  ] as const) {
    assert.equal(readLlmConfig({ LLM_ANALYZE_DAILY_CAP: value }).analyzeDailyCap, expected, value);
  }
  // It is independent of the recommendation cap, and the kill switch covers both.
  const config = readLlmConfig({ LLM_ANALYZE_DAILY_CAP: '7', LLM_DAILY_CALL_CAP: '9', LLM_DISABLED: '1' });
  assert.deepEqual([config.analyzeDailyCap, config.dailyCallCap, config.disabled], [7, 9, true]);
});

test('config: LLM_DAILY_CALL_CAP is a whole number from 1, otherwise the default 1000 (FR4.1)', () => {
  assert.equal(readLlmConfig({}).dailyCallCap, 1000);
  for (const [value, expected] of [
    ['1', 1], ['50', 50], ['300', 300], ['100000', 100000],
    ['0', 1000], ['-3', 1000], ['1.5', 1000], ['x', 1000], ['', 1000], [' ', 1000],
  ] as const) {
    assert.equal(readLlmConfig({ LLM_DAILY_CALL_CAP: value }).dailyCallCap, expected, value);
  }
});

test('config: only LLM_DISABLED set to exactly "1" is the kill switch', () => {
  assert.equal(readLlmConfig({ LLM_DISABLED: '1' }).disabled, true);
  for (const value of ['0', 'true', 'yes', '', '11', ' 1']) {
    assert.equal(readLlmConfig({ LLM_DISABLED: value }).disabled, false, value);
  }
});

// ---- budget (NFR5.4, NFR5.5) ----

function clock(startMs: number): { now: () => number; set: (ms: number) => void } {
  let t = startMs;
  return { now: () => t, set: (ms) => { t = ms; } };
}

test('budget: counts calls and refuses once the cap is reached', () => {
  const c = clock(Date.UTC(2026, 11, 16, 10, 0, 0));
  const budget = createBudget({ cap: 3, disabled: false, now: c.now });
  assert.deepEqual([budget.tryTake(), budget.tryTake(), budget.tryTake()], [true, true, true]);
  assert.equal(budget.tryTake(), false);
  assert.equal(budget.tryTake(), false);
});

test('budget: the count resets when the UTC day changes', () => {
  const c = clock(Date.UTC(2026, 11, 16, 23, 59, 58));
  const budget = createBudget({ cap: 2, disabled: false, now: c.now });
  assert.equal(budget.tryTake(), true);
  assert.equal(budget.tryTake(), true);
  assert.equal(budget.tryTake(), false);
  c.set(Date.UTC(2026, 11, 16, 23, 59, 59, 999));
  assert.equal(budget.tryTake(), false);
  c.set(Date.UTC(2026, 11, 17, 0, 0, 0, 0));
  assert.equal(budget.tryTake(), true);
  assert.equal(budget.tryTake(), true);
  assert.equal(budget.tryTake(), false);
});

test('budget: the kill switch is reported, and the counter does not grow without calls', () => {
  const c = clock(Date.UTC(2026, 11, 16, 10, 0, 0));
  assert.equal(createBudget({ cap: 5, disabled: true, now: c.now }).isDisabled(), true);
  const open = createBudget({ cap: 1, disabled: false, now: c.now });
  assert.equal(open.isDisabled(), false);
  open.isDisabled();
  assert.equal(open.tryTake(), true);
});

// ---- cache (NFR5.6, NFR5.8, NFR5.11, NFR5.12) ----

test('cache: a stored answer is returned, an unknown key is a miss', () => {
  const c = clock(1_000_000);
  const cache = createWhyCache({ now: c.now });
  const key = makeCacheKey('{"a":1}', 'mid');
  assert.equal(cache.get(key), undefined);
  cache.set(key, { m001: 'First.', t001: 'Second.' });
  assert.deepEqual(cache.get(key), { m001: 'First.', t001: 'Second.' });
});

test('cache: an entry lasts 10 minutes and is removed when found expired', () => {
  assert.equal(CACHE_TTL_MS, 10 * 60 * 1000);
  const c = clock(5_000_000);
  const cache = createWhyCache({ now: c.now });
  const key = makeCacheKey('x', '');
  cache.set(key, { m001: 'Sentence.' });
  c.set(5_000_000 + CACHE_TTL_MS - 1);
  assert.deepEqual(cache.get(key), { m001: 'Sentence.' });
  c.set(5_000_000 + CACHE_TTL_MS);
  assert.equal(cache.get(key), undefined);
  assert.equal(cache.size(), 0);
});

test('cache: at most 100 entries; the 101st drops the oldest', () => {
  assert.equal(CACHE_MAX_ENTRIES, 100);
  const c = clock(1_000);
  const cache = createWhyCache({ now: c.now });
  for (let i = 0; i < 100; i += 1) cache.set(`k${i}`, { p: `s${i}` });
  assert.equal(cache.size(), 100);
  cache.set('k100', { p: 's100' });
  assert.equal(cache.size(), 100);
  assert.equal(cache.get('k0'), undefined);
  assert.deepEqual(cache.get('k1'), { p: 's1' });
  assert.deepEqual(cache.get('k100'), { p: 's100' });
});

test('cache: an entry holds only the expiry and the sentences by product id', () => {
  const c = clock(2_000);
  const cache = createWhyCache({ now: c.now });
  const analysisText = JSON.stringify({ skin_type: 'oily', summary: 'my private summary' });
  const key = makeCacheKey(analysisText, 'budget');
  cache.set(key, { m001: 'A sentence.' });
  const entries = cache.inspect();
  assert.equal(entries.length, 1);
  assert.deepEqual(Object.keys(entries[0].entry).sort(), ['expiresAt', 'why']);
  assert.equal(entries[0].entry.expiresAt, 2_000 + CACHE_TTL_MS);
  assert.equal(JSON.stringify(entries).includes('private summary'), false);
  assert.equal(JSON.stringify(entries).includes('oily'), false);
});

test('cache: the key is an HMAC that differs by analysis and tier and never shows the text', () => {
  const text = '{"skin_type":"oily","summary":"my private summary"}';
  const a = makeCacheKey(text, 'mid');
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.equal(makeCacheKey(text, 'mid'), a);
  assert.notEqual(makeCacheKey(text, 'budget'), a);
  assert.notEqual(makeCacheKey(text, ''), a);
  assert.notEqual(makeCacheKey(text.replace('oily', 'dry'), 'mid'), a);
  assert.equal(a.includes('oily'), false);
  // Not a plain SHA-256 of the user text, with or without the tier.
  for (const plain of [text, `${text}|mid`]) {
    assert.notEqual(a, createHash('sha256').update(plain).digest('hex'));
  }
});
