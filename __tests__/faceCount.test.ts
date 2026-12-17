import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countFaces, type DetectionLike } from '../lib/faceCount.ts';

function face(x: number, y: number, size: number, score: number): DetectionLike {
  return { boundingBox: { originX: x, originY: y, width: size, height: size }, categories: [{ score }] };
}

test('no detections is no face', () => {
  assert.equal(countFaces([]), 0);
});

test('one face is one face', () => {
  assert.equal(countFaces([face(100, 100, 300, 0.95)]), 1);
});

test('the same face listed twice with overlapping boxes counts once', () => {
  assert.equal(countFaces([face(100, 100, 300, 0.95), face(120, 110, 280, 0.8)]), 1);
  // a smaller box sitting inside the big one is the same face too
  assert.equal(countFaces([face(100, 100, 300, 0.95), face(160, 160, 120, 0.75)]), 1);
});

test('two clearly separate faces of similar size count as two', () => {
  assert.equal(countFaces([face(50, 100, 300, 0.95), face(600, 120, 260, 0.9)]), 2);
});

test('a weak or tiny extra detection in the background is ignored', () => {
  assert.equal(countFaces([face(100, 100, 300, 0.95), face(700, 50, 280, 0.55)]), 1); // not sure enough
  assert.equal(countFaces([face(100, 100, 300, 0.95), face(700, 50, 60, 0.9)]), 1); // far too small
});

test('a second face that is big enough and sure enough still counts', () => {
  assert.equal(countFaces([face(100, 100, 300, 0.95), face(700, 120, 120, 0.8)]), 2);
});

test('detections without a usable box are ignored, never counted', () => {
  assert.equal(countFaces([{ categories: [{ score: 0.9 }] }, face(100, 100, 300, 0.9)]), 1);
  assert.equal(countFaces([{ boundingBox: { originX: 0, originY: 0, width: 0, height: 0 }, categories: [{ score: 0.9 }] }]), 0);
});
