import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcScale } from '../lib/resizeImage.ts';

test('no scale-up for images smaller than maxPx', () => {
  assert.equal(calcScale(100, 100, 1024), 1);
});

test('scales landscape down by longest edge (width)', () => {
  assert.equal(calcScale(2048, 1024, 1024), 0.5);
});

test('scales portrait down by longest edge (height)', () => {
  assert.equal(calcScale(512, 2048, 1024), 0.5);
});

test('image exactly at maxPx passes through unchanged', () => {
  assert.equal(calcScale(1024, 768, 1024), 1);
});

test('never returns a scale above 1', () => {
  assert.ok(calcScale(10, 10, 9999) <= 1);
});
