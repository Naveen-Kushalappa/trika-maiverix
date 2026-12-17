import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildRoutine, type RoutineProduct } from '../lib/routine.ts';
import { candidates, pickByStep, type AnalysisInput } from '../lib/recommend.ts';
import type { Catalogue } from '../lib/catalogue.ts';

const catalogue = JSON.parse(readFileSync('data/catalogue.json', 'utf8')) as Catalogue;

function p(id: string, step: RoutineProduct['step'], ingredients: string[]): RoutineProduct {
  return { id, name: id, brand: 'B', step, key_ingredients: ingredients, all_ingredients: ingredients };
}

test('sunscreen is morning only; cleanser and moisturiser are in both lists (FR1.1, FR1.2, FR1.5)', () => {
  const r = buildRoutine([p('s', 'sunscreen', ['zinc_oxide']), p('m', 'moisturiser', ['ceramide_np']), p('c', 'cleanser', ['glycerin'])]);
  assert.deepEqual(r.am.map((s) => s.step), ['cleanser', 'moisturiser', 'sunscreen']);
  assert.deepEqual(r.pm.map((s) => s.step), ['cleanser', 'moisturiser']);
  assert.ok(r.am.every((s) => s.how.length > 0));
  assert.ok(r.pm.every((s) => s.how.length > 0));
});

test('retinol goes to night only and adds the sunscreen note (FR1.3, FR2.1)', () => {
  const r = buildRoutine([p('t', 'treatment', ['retinol']), p('s', 'sunscreen', ['zinc_oxide'])]);
  assert.deepEqual(r.pm.map((s) => s.productId), ['t']);
  assert.ok(!r.am.some((s) => s.productId === 't'));
  assert.ok(r.notes.some((n) => /sunscreen every morning/.test(n)));
});

test('hydroquinone and benzoyl peroxide go to night only (FR1.3)', () => {
  const r = buildRoutine([p('h', 'treatment', ['hydroquinone']), p('b', 'treatment', ['benzoyl_peroxide'])]);
  assert.deepEqual(r.pm.map((s) => s.productId).sort(), ['b', 'h']);
  assert.deepEqual(r.am, []);
});

test('vitamin C goes to the morning only; niacinamide goes to both (FR1.4)', () => {
  const r = buildRoutine([p('v', 'treatment', ['vitamin_c']), p('n', 'treatment', ['niacinamide'])]);
  assert.deepEqual(r.am.map((s) => s.productId).sort(), ['n', 'v']);
  assert.deepEqual(r.pm.map((s) => s.productId), ['n']);
});

test('a retinoid and an exfoliating acid at night get a different-nights note (FR2.2)', () => {
  const r = buildRoutine([p('r', 'treatment', ['retinol']), p('g', 'treatment', ['glycolic_acid'])]);
  assert.equal(r.pm.length, 2);
  assert.ok(r.notes.some((n) => /different nights/.test(n)));
});

test('no sunscreen adds an add-one note, and the last note is always the safety note (FR2.3, FR2.4)', () => {
  const r = buildRoutine([p('c', 'cleanser', ['glycerin'])]);
  assert.ok(r.notes.some((n) => /add one/.test(n)));
  assert.match(r.notes[r.notes.length - 1], /one new product at a time.*not medical advice/);
  const withSunscreen = buildRoutine([p('s', 'sunscreen', ['zinc_oxide'])]);
  assert.ok(!withSunscreen.notes.some((n) => /add one/.test(n)));
  assert.match(withSunscreen.notes[withSunscreen.notes.length - 1], /not medical advice/);
});

test('a routine from real picks uses only the given products and has a morning sunscreen; empty input gives empty lists (FR1.1)', () => {
  const analysis: AnalysisInput = { skin_type: 'oily', concerns: [{ type: 'acne', severity: 'moderate' }], sensitivity_flags: ['none'] };
  const picked = pickByStep(candidates(analysis, catalogue), analysis);
  const r = buildRoutine(picked);
  const ids = new Set(picked.map((x) => x.id));
  for (const s of [...r.am, ...r.pm]) assert.ok(ids.has(s.productId));
  assert.ok(r.am.some((s) => s.step === 'sunscreen'));
  const empty = buildRoutine([]);
  assert.deepEqual([empty.am, empty.pm], [[], []]);
});
