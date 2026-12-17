import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

// Static checks for the B4 security requirements (NFR2.2, NFR2.4, NFR2.5, NFR3.3, NFR3.8,
// NFR8.1). They read source text only; they never read .env.local.
//
// Assertions that wait for pass 2 of the build (plan step 8): the `.env.example` content and
// the route file's shape. They are skipped only while their file does not exist yet.

const NEW_MODULES = [
  'lib/readLimited.ts',
  'lib/recommendInput.ts',
  'lib/recommendWhy.ts',
  'lib/recommendService.ts',
  'lib/recommendClient.ts',
  'lib/llm/types.ts',
  'lib/llm/config.ts',
  'lib/llm/budget.ts',
  'lib/llm/cache.ts',
  'lib/llm/gemini.ts',
  'lib/llm/groq.ts',
  // A3 to A5: the photo analysis. contract.ts and analyzeOutcome.ts are shared with the page.
  'lib/contract.ts',
  'lib/analyzePrompt.ts',
  'lib/analyzeSummary.ts',
  'lib/analyzeUpload.ts',
  'lib/analyzeService.ts',
  'lib/analyzeOutcome.ts',
];

/** The analysis modules that read the photo or call a provider: never part of a browser bundle. */
const ANALYZE_SERVER_MODULES = [
  'lib/analyzePrompt.ts',
  'lib/analyzeSummary.ts',
  'lib/analyzeUpload.ts',
  'lib/analyzeService.ts',
];

/** Files a browser bundle must never reach (NFR2.2, security design). */
function isServerOnly(path: string): boolean {
  return (
    path.startsWith('lib/llm/') ||
    path.startsWith('app/api/') ||
    ANALYZE_SERVER_MODULES.includes(path) ||
    ['lib/recommendService.ts', 'lib/recommendWhy.ts', 'lib/recommendInput.ts', 'lib/readLimited.ts'].includes(path)
  );
}

function read(path: string): string {
  return readFileSync(path, 'utf8');
}

function importsOf(source: string): string[] {
  const found: string[] = [];
  const staticImport = /(?:^|[\n;])\s*(?:import|export)\s+(?:type\s+)?(?:[^'";]*?\s+from\s+)?['"]([^'"]+)['"]/g;
  const dynamicImport = /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g;
  const requireCall = /\brequire\(\s*['"]([^'"]+)['"]\s*\)/g;
  for (const pattern of [staticImport, dynamicImport, requireCall]) {
    for (const match of source.matchAll(pattern)) found.push(match[1]);
  }
  return found;
}

function resolveImport(from: string, specifier: string): string | null {
  let base: string;
  if (specifier.startsWith('@/')) base = specifier.slice(2);
  else if (specifier.startsWith('.')) base = normalize(join(dirname(from), specifier));
  else return null; // a package or a node: module
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx')]) {
    if (existsSync(candidate) && /\.(ts|tsx)$/.test(candidate)) return candidate;
  }
  return null;
}

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...sourceFiles(path));
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(path);
  }
  return out;
}

function isClientComponent(source: string): boolean {
  return /^\s*(?:\/\/[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*)*['"]use client['"]/.test(source);
}

/** Every file reachable from `entry` through imports, re-exports and dynamic imports. */
function importGraph(entry: string): Set<string> {
  const seen = new Set<string>();
  const queue = [entry];
  while (queue.length > 0) {
    const file = queue.pop() as string;
    if (seen.has(file)) continue;
    seen.add(file);
    for (const specifier of importsOf(read(file))) {
      const target = resolveImport(file, specifier);
      if (target) queue.push(target);
    }
  }
  return seen;
}

test('the new modules exist and import only relative files and node:crypto (NFR3.3, NFR8.1)', () => {
  for (const file of NEW_MODULES) {
    assert.ok(existsSync(file), `${file} is missing`);
    for (const specifier of importsOf(read(file))) {
      const allowed = specifier.startsWith('.') || specifier === 'node:crypto';
      assert.ok(allowed, `${file} imports ${specifier}`);
    }
  }
});

test('the new modules use named exports only (NFR8.1)', () => {
  for (const file of NEW_MODULES) {
    assert.ok(existsSync(file), `${file} is missing`);
    assert.equal(/export\s+default\b/.test(read(file)), false, file);
  }
});

test('only lib/llm/config.ts reads the environment or names a key variable (NFR2.1)', () => {
  for (const file of NEW_MODULES) {
    assert.ok(existsSync(file), `${file} is missing`);
    if (file === 'lib/llm/config.ts') continue;
    const source = read(file);
    assert.equal(/process\.env/.test(source), false, `${file} reads process.env`);
    assert.equal(/GEMINI_API_KEY|GROQ_API_KEY/.test(source), false, `${file} names a key variable`);
  }
  assert.ok(/process\.env/.test(read('lib/llm/config.ts')));
});

test('no module reads the caller\'s address or forwarding headers (NFR3.8)', () => {
  for (const file of NEW_MODULES) {
    assert.ok(existsSync(file), `${file} is missing`);
    const source = read(file).toLowerCase();
    for (const forbidden of ['x-forwarded-for', 'x-real-ip', 'cf-connecting-ip', 'remoteaddress']) {
      assert.equal(source.includes(forbidden), false, `${file} mentions ${forbidden}`);
    }
  }
});

test('no client component reaches the provider layer or the server-only logic (NFR2.2)', () => {
  const entries = [...sourceFiles('app'), ...sourceFiles('lib')].filter((file) =>
    isClientComponent(read(file)),
  );
  assert.ok(entries.length >= 5, `found only ${entries.length} client components`);
  // The browser-side wrapper is held to the same rule even though it has no directive.
  assert.ok(existsSync('lib/recommendClient.ts'), 'lib/recommendClient.ts is missing');
  entries.push('lib/recommendClient.ts');
  for (const entry of entries) {
    for (const reached of importGraph(entry)) {
      assert.equal(isServerOnly(reached), false, `${entry} reaches ${reached}`);
    }
  }
});

test('the upload page and the browser-side decision module reach no analysis server module (NFR2.2, NFR2.3)', () => {
  assert.ok(existsSync('lib/analyzeOutcome.ts'), 'lib/analyzeOutcome.ts is missing');
  for (const entry of ['app/upload/page.tsx', 'lib/analyzeOutcome.ts']) {
    for (const reached of importGraph(entry)) {
      assert.equal(ANALYZE_SERVER_MODULES.includes(reached), false, `${entry} reaches ${reached}`);
      assert.equal(isServerOnly(reached), false, `${entry} reaches ${reached}`);
    }
  }
  // The decision module is really shared with the browser: it needs the validator and the messages.
  const graph = importGraph('lib/analyzeOutcome.ts');
  assert.ok(graph.has('lib/contract.ts') && graph.has('lib/qualityMessages.ts'));
});

test('the graph walker really follows relative, @/ and dynamic imports (guards against a vacuous check)', () => {
  const graph = importGraph('app/recommendations/page.tsx');
  assert.ok(graph.has('lib/recommendations.ts'));
  assert.ok(graph.size >= 3);
});

test('no NEXT_PUBLIC_ name for a key, secret or token exists in app/ or lib/ (NFR2.2)', () => {
  for (const file of [...sourceFiles('app'), ...sourceFiles('lib')]) {
    assert.equal(/NEXT_PUBLIC_[A-Z0-9_]*(KEY|SECRET|TOKEN)/i.test(read(file)), false, file);
  }
  if (existsSync('.env.example')) {
    assert.equal(/NEXT_PUBLIC_[A-Z0-9_]*(KEY|SECRET|TOKEN)/i.test(read('.env.example')), false);
  }
});

test(
  '.env.example holds the seven names with empty values (NFR2.5)',
  { skip: existsSync('.env.example') ? false : 'waits for pass 2 (plan step 8 writes .env.example)' },
  () => {
    const entries = read('.env.example')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== '' && !line.startsWith('#'))
      .map((line) => {
        const at = line.indexOf('=');
        assert.ok(at > 0, `not NAME=value: ${line}`);
        return [line.slice(0, at).trim(), line.slice(at + 1).trim()] as const;
      });
    // The seven B4 names, plus LLM_ANALYZE_DAILY_CAP once pass 2 of A3 documents it (FR7.1).
    const names = entries.map(([name]) => name).filter((name) => name !== 'LLM_ANALYZE_DAILY_CAP');
    assert.deepEqual(names.sort(), [
      'GEMINI_API_KEY',
      'GEMINI_MODEL',
      'GROQ_API_KEY',
      'GROQ_MODEL',
      'LLM_DAILY_CALL_CAP',
      'LLM_DISABLED',
      'LLM_MAX_OUTPUT_TOKENS',
    ]);
    for (const [name, value] of entries) assert.equal(value, '', `${name} must be empty`);
  },
);

test(
  'the route file answers POST only and has no logic of its own (FR1.3, NFR6.3)',
  { skip: existsSync('app/api/recommend/route.ts') ? false : 'waits for pass 2 (plan step 8 writes the route)' },
  () => {
    const source = read('app/api/recommend/route.ts');
    assert.ok(/export\s+async\s+function\s+POST\b/.test(source));
    assert.equal(/export\s+(async\s+)?function\s+(GET|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/.test(source), false);
    assert.equal(/NEXT_PUBLIC_/.test(source), false);
    assert.equal(/x-forwarded-for|x-real-ip/i.test(source), false);
  },
);

// FR3.1: explicit Vercel time limits, in seconds, as the Next.js route segment config
test('both routes export maxDuration: 30 s for the photo analysis, 10 s for the recommendations (FR3.1)', () => {
  assert.ok(/^export const maxDuration = 30;$/m.test(read('app/api/analyze/route.ts')));
  assert.ok(/^export const maxDuration = 10;$/m.test(read('app/api/recommend/route.ts')));
});

// FR5.4, NFR4: the load test script holds no key name and reads no environment or env file
test('the load test scripts name no key variable and read no environment (FR5.4, NFR4)', () => {
  for (const file of ['scripts/loadTestCore.mjs', 'scripts/load-test.mjs']) {
    assert.ok(existsSync(file), `${file} is missing`);
    const source = read(file);
    assert.equal(/GEMINI_API_KEY|GROQ_API_KEY|API_KEY|process\.env|\.env/.test(source), false, file);
  }
});
