// Load test of the two API routes, for the demo (about 50 people at once).
//
//   node scripts/load-test.mjs <baseUrl> [--users 50] [--route recommend|analyze|both] [--photo <path>]
//
// Every user sends one request at the same moment. /api/recommend gets a different valid
// analysis per user; /api/analyze gets a photo (a tiny built-in PNG unless --photo is given).
// Prints status counts and min / p50 / p95 / max per route, the target and PASS or FAIL.
// Exit code 0 = pass, 1 = fail, 2 = wrong usage. It reads no file except --photo, sends nothing
// but the test requests to <baseUrl>, and never needs or prints a key.

import { readFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { distinctAnalyses, summarize, verdict } from './loadTestCore.mjs';

// The recommend route ends by its own 6.5 s deadline; 0.5 s more covers the network and the
// server's own overhead as the client measures it.
const TARGET_P95_MS = { recommend: 7000, analyze: 20000 };
const REQUEST_TIMEOUT_MS = 60000;
const MAX_USERS = 1000;

// A valid 1x1 PNG. The route judges the type from the bytes (JPEG or PNG only), so this reaches
// the model, which will most likely call it unusable: a valid 200 "retake" answer that still
// exercises the whole route.
const TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

const USAGE =
  'Usage: node scripts/load-test.mjs <baseUrl> [--users 50] [--route recommend|analyze|both] [--photo <path>]';

function usageError(message) {
  console.error(`${message}\n${USAGE}`);
  process.exit(2);
}

function parseArgs(argv) {
  const options = { baseUrl: '', users: 50, route: 'both', photo: null };
  const rest = argv.slice(2);
  for (let i = 0; i < rest.length; i += 1) {
    const arg = rest[i];
    if (arg === '--users' || arg === '--route' || arg === '--photo') {
      const value = rest[i + 1];
      if (value === undefined || value.startsWith('--')) usageError(`${arg} needs a value.`);
      i += 1;
      if (arg === '--users') {
        if (!/^\d{1,4}$/.test(value) || Number(value) < 1 || Number(value) > MAX_USERS) {
          usageError(`--users must be a whole number from 1 to ${MAX_USERS}.`);
        }
        options.users = Number(value);
      } else if (arg === '--route') {
        if (!['recommend', 'analyze', 'both'].includes(value)) usageError('--route must be recommend, analyze or both.');
        options.route = value;
      } else {
        options.photo = value;
      }
    } else if (arg.startsWith('--')) {
      usageError(`Unknown option ${arg}.`);
    } else if (options.baseUrl === '') {
      options.baseUrl = arg;
    } else {
      usageError(`Unexpected argument ${arg}.`);
    }
  }
  if (options.baseUrl === '') usageError('The base URL is missing.');
  try {
    const url = new URL(options.baseUrl);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('protocol');
    options.baseUrl = url.origin + url.pathname.replace(/\/+$/, '');
  } catch {
    usageError(`"${options.baseUrl}" is not an http(s) URL.`);
  }
  return options;
}

/** The photo bytes and their type: the built-in PNG, or the file of --photo (JPEG or PNG only). */
async function loadPhoto(path) {
  if (path === null) {
    return { bytes: Buffer.from(TINY_PNG_BASE64, 'base64'), type: 'image/png', name: 'front.png', builtIn: true };
  }
  let bytes;
  try {
    bytes = await readFile(path);
  } catch {
    usageError(`Cannot read the photo file "${path}".`);
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { bytes, type: 'image/jpeg', name: 'front.jpg', builtIn: false };
  }
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return { bytes, type: 'image/png', name: 'front.png', builtIn: false };
  }
  return usageError('--photo must be a JPEG or PNG file (the route refuses other types).');
}

/** One timed request. Never throws: a network error or timeout is status 0. */
async function timed(url, init) {
  const start = performance.now();
  try {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    await response.arrayBuffer(); // the whole answer counts
    return { ok: response.ok, status: response.status, ms: Math.round(performance.now() - start) };
  } catch {
    return { ok: false, status: 0, ms: Math.round(performance.now() - start) };
  }
}

async function runRecommend(baseUrl, users) {
  const analyses = distinctAnalyses(users);
  return Promise.all(
    analyses.map((analysis, index) =>
      timed(`${baseUrl}/api/recommend`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ analysis, budget_tier: ['budget', 'mid', 'premium'][index % 3] }),
      }),
    ),
  );
}

async function runAnalyze(baseUrl, users, photo) {
  return Promise.all(
    Array.from({ length: users }, () => {
      const form = new FormData();
      form.append('front', new Blob([photo.bytes], { type: photo.type }), photo.name);
      return timed(`${baseUrl}/api/analyze`, { method: 'POST', body: form });
    }),
  );
}

function report(route, summary, result) {
  const target = TARGET_P95_MS[route];
  const counts = Object.entries(summary.statuses)
    .map(([status, count]) => `${status === '0' ? 'network error' : status}: ${count}`)
    .join(', ');
  console.log(`\n/api/${route}  (${summary.count} users at once)`);
  console.log(`  statuses   ${counts}`);
  console.log(`  time (ms)  min ${summary.min}   p50 ${summary.p50}   p95 ${summary.p95}   max ${summary.max}`);
  console.log(`  target     p95 <= ${target} ms, no 5xx, no network error`);
  console.log(`  result     ${result.pass ? 'PASS' : 'FAIL'}`);
  for (const reason of result.reasons) console.log(`    - ${reason}`);
}

async function main() {
  const options = parseArgs(process.argv);
  const routes = options.route === 'both' ? ['recommend', 'analyze'] : [options.route];
  const photo = routes.includes('analyze') ? await loadPhoto(options.photo) : null;
  console.log(`Load test of ${options.baseUrl}: ${options.users} users, routes: ${routes.join(' and ')}`);
  if (photo?.builtIn) {
    console.log(
      'Photo: a built-in 1x1 PNG. The model will probably call it unusable, which is a valid 200 "retake" answer and still exercises the route. Use --photo <path> for a real JPEG or PNG.',
    );
  }

  let allPass = true;
  for (const route of routes) {
    const results =
      route === 'recommend'
        ? await runRecommend(options.baseUrl, options.users)
        : await runAnalyze(options.baseUrl, options.users, photo);
    const summary = summarize(results);
    const result = verdict(summary, TARGET_P95_MS[route]);
    report(route, summary, result);
    if (!result.pass) allPass = false;
  }
  console.log(`\n${allPass ? 'PASS' : 'FAIL'}`);
  process.exit(allPass ? 0 : 1);
}

await main();
