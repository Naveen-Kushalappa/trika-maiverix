import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getRecommendations, RecommendError } from '../lib/recommendClient.ts';
import type { RecommendAnalysis } from '../lib/recommendations.ts';

const analysis: RecommendAnalysis = {
  skin_type: 'oily',
  concerns: [{ type: 'acne', severity: 'mild', zones: ['chin'] }],
  sensitivity_flags: ['none'],
  referral_flag: false,
  confidence: 'high',
  summary: null,
};

interface Seen {
  url: string;
  init: RequestInit;
}

function fakeFetch(answer: () => Response | Promise<Response>): {
  fetchImpl: typeof fetch;
  seen: Seen[];
} {
  const seen: Seen[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    seen.push({ url: String(url), init });
    return answer();
  }) as unknown as typeof fetch;
  return { fetchImpl, seen };
}

const reply = (body: unknown, status = 200) =>
  new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });

// FR8.1

test('posts the analysis and the budget tier as JSON to /api/recommend', async () => {
  const f = fakeFetch(() => reply({ products: [] }));
  await getRecommendations(analysis, 'mid', f.fetchImpl);
  assert.equal(f.seen.length, 1);
  assert.equal(f.seen[0].url, '/api/recommend');
  assert.equal(f.seen[0].init.method, 'POST');
  assert.equal((f.seen[0].init.headers as Record<string, string>)['content-type'], 'application/json');
  assert.deepEqual(JSON.parse(String(f.seen[0].init.body)), { analysis, budget_tier: 'mid' });
});

test('the tier is left out of the body for "all", which is also the default', async () => {
  const f = fakeFetch(() => reply({ products: [] }));
  await getRecommendations(analysis, 'all', f.fetchImpl);
  await getRecommendations(analysis, undefined, f.fetchImpl);
  for (const seen of f.seen) {
    assert.deepEqual(Object.keys(JSON.parse(String(seen.init.body))), ['analysis']);
  }
});

// FR2.2

test('the request carries allergies only when some are given', async () => {
  const f = fakeFetch(() => reply({ products: [] }));
  await getRecommendations(analysis, 'mid', f.fetchImpl, ['retinol', 'fragrance']);
  await getRecommendations(analysis, 'all', f.fetchImpl, ['retinol']);
  await getRecommendations(analysis, 'all', f.fetchImpl, []);
  await getRecommendations(analysis, 'all', f.fetchImpl);
  const bodies = f.seen.map((s) => JSON.parse(String(s.init.body)));
  assert.deepEqual(bodies[0], { analysis, budget_tier: 'mid', allergies: ['retinol', 'fragrance'] });
  assert.deepEqual(bodies[1], { analysis, allergies: ['retinol'] });
  assert.deepEqual(Object.keys(bodies[2]), ['analysis']);
  assert.deepEqual(Object.keys(bodies[3]), ['analysis']);
});

test('a 200 answer returns the products', async () => {
  const products = [{ id: 'c001', why: 'A sentence.', outside_budget: false }];
  const f = fakeFetch(() => reply({ products }));
  assert.deepEqual(await getRecommendations(analysis, 'all', f.fetchImpl), { products });
});

// FR8.2

test('a 400 invalid_analysis becomes a RecommendError carrying the status and the code', async () => {
  const f = fakeFetch(() =>
    reply({ error: { code: 'invalid_analysis', message: 'The analysis is not valid.' } }, 400),
  );
  await assert.rejects(getRecommendations(analysis, 'all', f.fetchImpl), (error: unknown) => {
    assert.ok(error instanceof RecommendError);
    assert.ok(error instanceof Error);
    assert.equal(error.status, 400);
    assert.equal(error.code, 'invalid_analysis');
    return true;
  });
});

test('a 500, a network failure and an unreadable 200 become errors without a code', async () => {
  const cases: Array<[() => Response | Promise<Response>, number]> = [
    [() => reply({ error: { code: 'internal_error', message: 'x' } }, 500), 500],
    [() => reply('<html>bad gateway</html>', 502), 502],
    [() => { throw new TypeError('Failed to fetch'); }, 0],
    [() => reply('not json', 200), 200],
    [() => reply({ nothing: true }, 200), 200],
  ];
  for (const [answer, status] of cases) {
    const f = fakeFetch(answer);
    await assert.rejects(getRecommendations(analysis, 'all', f.fetchImpl), (error: unknown) => {
      assert.ok(error instanceof RecommendError);
      assert.equal(error.status, status);
      assert.equal(error.code, undefined);
      assert.ok(error.message.length > 0);
      return true;
    });
  }
});
