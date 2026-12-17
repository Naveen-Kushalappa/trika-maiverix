import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const reportSource = readFileSync(new URL('../app/report/page.tsx', import.meta.url), 'utf8');

test('skin-color row aligns label to the top of its value, not the center', () => {
  const skinColorBlock = reportSource.split('Skin color')[0].split('skinRows.skinColor &&')[1];
  assert.match(skinColorBlock!, /items-start/);
});

test('each concern row aligns its label to the top of its value, not the center', () => {
  const concernRowBlock = reportSource.split('row.state.kind === \'unknown\'')[1];
  assert.match(concernRowBlock!.split('\n')[1], /items-start/);
});

test('the severity pill itself keeps items-center (out of scope for this fix)', () => {
  const pillBlock = reportSource.split('SEVERITY_COLOUR[row.state.severity]')[0];
  const lastPillOpenTag = pillBlock.split('<div className=').pop();
  assert.match(lastPillOpenTag!, /items-center/);
});
