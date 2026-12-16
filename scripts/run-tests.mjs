// Runs the unit tests with `node --test`.
// Newer Node versions strip TypeScript types by default and no longer accept
// --experimental-transform-types; older ones need it. Add the flag only when
// this Node still knows it. Pass test file paths to run only those; with none
// given, every *.test.ts under __tests__/ runs.
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const FLAG = '--experimental-transform-types';
const flags = process.allowedNodeEnvironmentFlags.has(FLAG) ? [FLAG] : [];

let files = process.argv.slice(2);
if (files.length === 0) {
  files = readdirSync('__tests__')
    .filter((name) => name.endsWith('.test.ts'))
    .map((name) => join('__tests__', name));
}

if (files.length === 0) {
  console.error('No test files found in __tests__/');
  process.exit(1);
}

const result = spawnSync(process.execPath, [...flags, '--test', ...files], { stdio: 'inherit' });
if (result.error) {
  console.error(`Could not start the tests: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
