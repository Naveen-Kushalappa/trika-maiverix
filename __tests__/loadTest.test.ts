import { test } from 'node:test';
import assert from 'node:assert/strict';
import { distinctAnalyses, percentile, summarize, verdict } from '../scripts/loadTestCore.mjs';
import { CONCERN_TYPES, SENSITIVITY_FLAGS, SEVERITIES, SKIN_TYPES, ZONES } from '../lib/contract.ts';
import { parseRecommendBody } from '../lib/recommendInput.ts';

interface Analysis {
  skin_type: string;
  concerns: { type: string; severity: string; zones: string[] }[];
  sensitivity_flags: string[];
}
type Result = { ok: boolean; status: number; ms: number };
const ok = (ms: number): Result => ({ ok: true, status: 200, ms });

// FR5.1
test('percentile picks the nearest-rank value of a sorted list', () => {
  const sorted = [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000];
  assert.equal(percentile(sorted, 50), 500);
  assert.equal(percentile(sorted, 95), 1000);
  assert.equal(percentile(sorted, 0), 100);
  assert.equal(percentile(sorted, 100), 1000);
  assert.equal(percentile([42], 95), 42);
  assert.equal(percentile([], 95), 0);
});

test('summarize counts statuses and gives min, p50, p95, max and the failures', () => {
  const results: Result[] = [
    ok(300), ok(100), ok(200), ok(400),
    { ok: false, status: 503, ms: 50 },
    { ok: false, status: 0, ms: 900 },
  ];
  const s = summarize(results);
  assert.equal(s.count, 6);
  assert.deepEqual(s.statuses, { 0: 1, 200: 4, 503: 1 });
  assert.equal(s.min, 50);
  assert.equal(s.max, 900);
  assert.equal(s.p50, 200);
  assert.equal(s.p95, 900);
  assert.equal(s.failures, 2);
});

test('summarize of no results is all zeros', () => {
  assert.deepEqual(summarize([]), { count: 0, statuses: {}, min: 0, p50: 0, p95: 0, max: 0, failures: 0 });
});

// FR5.2: every user sends a different body, and every body is a valid section 8 analysis
test('distinctAnalyses gives n different valid analyses', () => {
  const list = distinctAnalyses(50);
  assert.equal(list.length, 50);
  assert.equal(new Set(list.map((a: unknown) => JSON.stringify(a))).size, 50);
  const skinTypes = new Set(list.map((a: { skin_type: string }) => a.skin_type));
  assert.deepEqual([...skinTypes].sort(), ['combination', 'dry', 'normal', 'oily']);
  for (const analysis of list as Analysis[]) {
    const body = JSON.stringify({ analysis, budget_tier: 'mid' });
    assert.equal(parseRecommendBody(body).ok, true, body);
    assert.ok((SKIN_TYPES as readonly string[]).includes(analysis.skin_type));
    for (const concern of analysis.concerns) {
      assert.ok((CONCERN_TYPES as readonly string[]).includes(concern.type));
      assert.ok((SEVERITIES as readonly string[]).includes(concern.severity));
      for (const zone of concern.zones) assert.ok((ZONES as readonly string[]).includes(zone));
    }
    for (const flag of analysis.sensitivity_flags) assert.ok((SENSITIVITY_FLAGS as readonly string[]).includes(flag));
  }
});

test('distinctAnalyses of 1 or 0 does not fail', () => {
  assert.equal(distinctAnalyses(1).length, 1);
  assert.deepEqual(distinctAnalyses(0), []);
});

// FR5.3
test('verdict passes a clean, fast run', () => {
  const s = summarize([ok(100), ok(200), ok(300)]);
  assert.deepEqual(verdict(s, 5000), { pass: true, reasons: [] });
});

test('verdict fails on any 5xx, on a network error and on a slow 95th percentile', () => {
  const withFive = verdict(summarize([ok(100), { ok: false, status: 500, ms: 90 }]), 5000);
  assert.equal(withFive.pass, false);
  assert.ok(withFive.reasons.some((r: string) => /5xx|500/.test(r)));

  const withNetwork = verdict(summarize([ok(100), { ok: false, status: 0, ms: 90 }]), 5000);
  assert.equal(withNetwork.pass, false);
  assert.ok(withNetwork.reasons.some((r: string) => /network/i.test(r)));

  const slow = verdict(summarize([ok(100), ok(6000)]), 5000);
  assert.equal(slow.pass, false);
  assert.ok(slow.reasons.some((r: string) => /p95/.test(r)));
});

test('verdict allows 4xx answers (they are not server failures) and p95 exactly on the target', () => {
  const s = summarize([ok(5000), { ok: true, status: 400, ms: 10 }]);
  assert.deepEqual(verdict(s, 5000), { pass: true, reasons: [] });
});
