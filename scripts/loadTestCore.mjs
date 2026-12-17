// The pure parts of scripts/load-test.mjs: statistics, the test data and the pass or fail
// verdict. Node built-ins only, no network, no file and no environment access, so the unit
// tests can import it without a build step.

/** The vocabularies of SPEC section 8 (a copy: this script runs outside the TypeScript build). */
const SKIN_TYPES = ['oily', 'dry', 'combination', 'normal'];
const CONCERN_TYPES = [
  'acne',
  'dark_spots',
  'pigmentation',
  'enlarged_pores',
  'dryness',
  'oiliness',
  'fine_lines',
  'redness',
  'dark_circles',
];
const SEVERITIES = ['mild', 'moderate', 'severe'];
const ZONES = ['forehead', 'nose', 'left_cheek', 'right_cheek', 'chin', 'under_eyes', 't_zone'];
const FLAG_SETS = [['none'], ['redness'], ['irritation'], ['redness', 'irritation']];

/**
 * Nearest-rank percentile of an ascending list of numbers; 0 for an empty list.
 * @param {number[]} sortedMs
 * @param {number} p 0 to 100
 */
export function percentile(sortedMs, p) {
  if (sortedMs.length === 0) return 0;
  const rank = Math.ceil((p / 100) * sortedMs.length);
  return sortedMs[Math.min(sortedMs.length - 1, Math.max(0, rank - 1))];
}

/**
 * Status counts, timing figures and the number of failed requests of one run.
 * @param {{ ok: boolean, status: number, ms: number }[]} results
 */
export function summarize(results) {
  /** @type {Record<number, number>} */
  const statuses = {};
  for (const result of results) statuses[result.status] = (statuses[result.status] ?? 0) + 1;
  const times = results.map((result) => result.ms).sort((a, b) => a - b);
  return {
    count: results.length,
    statuses,
    min: times.length > 0 ? times[0] : 0,
    p50: percentile(times, 50),
    p95: percentile(times, 95),
    max: times.length > 0 ? times[times.length - 1] : 0,
    failures: results.filter((result) => !result.ok).length,
  };
}

/**
 * n different valid analyses of SPEC section 8, so that no two request bodies are equal (and
 * the server's cache cannot answer them all). Distinct for n up to 252.
 * @param {number} n
 */
export function distinctAnalyses(n) {
  const list = [];
  for (let i = 0; i < n; i += 1) {
    const concernCount = 1 + (i % 3);
    const concerns = [];
    for (let k = 0; k < concernCount; k += 1) {
      const zoneA = ZONES[(i + 2 * k) % ZONES.length];
      const zoneB = ZONES[(i + 3 * k + 1) % ZONES.length];
      concerns.push({
        type: CONCERN_TYPES[(i + k) % CONCERN_TYPES.length],
        severity: SEVERITIES[(Math.floor(i / 36) + k) % SEVERITIES.length],
        zones: k % 2 === 0 ? [zoneA] : [...new Set([zoneA, zoneB])],
      });
    }
    list.push({
      skin_type: SKIN_TYPES[i % SKIN_TYPES.length],
      concerns,
      sensitivity_flags: FLAG_SETS[i % FLAG_SETS.length],
      summary: null,
    });
  }
  return list;
}

/**
 * Pass or fail of one route's run: any 5xx, any network error (status 0) or a 95th percentile
 * over the target fails. A 4xx is the caller's own error and does not fail the run.
 * @param {ReturnType<typeof summarize>} summary
 * @param {number} targetP95Ms
 * @returns {{ pass: boolean, reasons: string[] }}
 */
export function verdict(summary, targetP95Ms) {
  const reasons = [];
  let serverErrors = 0;
  for (const [status, count] of Object.entries(summary.statuses)) {
    if (Number(status) >= 500) serverErrors += count;
  }
  if (serverErrors > 0) reasons.push(`${serverErrors} request(s) ended in a 5xx status`);
  const networkErrors = summary.statuses[0] ?? 0;
  if (networkErrors > 0) reasons.push(`${networkErrors} request(s) had a network error or timeout (status 0)`);
  if (summary.p95 > targetP95Ms) reasons.push(`p95 ${summary.p95} ms is over the target of ${targetP95Ms} ms`);
  return { pass: reasons.length === 0, reasons };
}
