import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  acneAndPores,
  cheekAsymmetry,
  countMarks,
  darkSpotsAndRedness,
  swellingOf,
  turnedAwayCheek,
  classifySkinColor,
  isMediapipeInfoLine,
  onPersonSides,
  toPersonSide,
  itaOf,
  rgbToLab,
  ACNE_MIN_SPOTS,
  ACNE_MIN_ZONE_SPOTS,
  ACNE_MODERATE_SPOTS,
  ACNE_SEVERE_SPOTS,
  DARK_SPOTS_MIN_MARKS,
  PORES_MIN_DENSITY,
  REDNESS_MIN_DENSITY,
  SWELLING_MIN_ASYMMETRY,
} from '../lib/faceCheck.ts';

// Skin colour: brightness (luma) and warmth (red over the green/blue mean) of the sampled skin.
test('bright, warm skin is fair', () => {
  assert.equal(classifySkinColor(240, 215, 200), 'fair');
  assert.equal(classifySkinColor(190, 140, 115), 'fair');
});

test('mid-brightness or warm skin is dusky', () => {
  assert.equal(classifySkinColor(150, 105, 85), 'dusky');
  assert.equal(classifySkinColor(220, 225, 230), 'dusky'); // bright but cool
  assert.equal(classifySkinColor(90, 60, 50), 'dusky'); // dark but warm
});

test('dark and not warm is dark', () => {
  assert.equal(classifySkinColor(60, 70, 75), 'dark');
});

test('only the three buckets are ever returned', () => {
  for (let r = 0; r <= 255; r += 51) for (let g = 0; g <= 255; g += 51) for (let b = 0; b <= 255; b += 51) {
    assert.ok(['fair', 'dusky', 'dark'].includes(classifySkinColor(r, g, b)));
  }
});

test('0-1 normalised RGB gives the same bucket as 0-255', () => {
  assert.equal(classifySkinColor(150 / 255, 105 / 255, 85 / 255), classifySkinColor(150, 105, 85));
  assert.equal(classifySkinColor(60 / 255, 70 / 255, 75 / 255), 'dark');
});

test('rgbToLab matches known CIELAB values', () => {
  const white = rgbToLab(255, 255, 255);
  assert.ok(Math.abs(white.L - 100) < 0.5 && Math.abs(white.a) < 0.5 && Math.abs(white.b) < 0.5);
  const black = rgbToLab(0, 0, 0);
  assert.ok(Math.abs(black.L) < 0.5);
  const red = rgbToLab(255, 0, 0); // L 53.2, a 80.1, b 67.2
  assert.ok(Math.abs(red.L - 53.2) < 1 && Math.abs(red.a - 80.1) < 1.5 && Math.abs(red.b - 67.2) < 1.5);
});

test('ITA is high for light skin and negative for deep skin', () => {
  assert.ok(itaOf(80, 10) > 60);
  assert.ok(itaOf(35, 12) < 0);
});

// ---- Acne and pores ---------------------------------------------------------------------------
// acne: separate red spots in the zone; pores: share of the zone's skin that is pore pits.
const clear = { acne: 0, pores: 0 };

test('acne and pores never report the same zone', () => {
  const both = { acne: 5, pores: PORES_MIN_DENSITY * 3 };
  const r = acneAndPores({ forehead: both, left_cheek: both, right_cheek: { acne: 0, pores: PORES_MIN_DENSITY * 3 } });
  for (const z of r.acne.zones) assert.ok(!r.pores.zones.includes(z), `${z} is in both`);
  assert.deepEqual(r.acne.zones, ['forehead', 'left_cheek']);
  assert.deepEqual(r.pores.zones, ['right_cheek']);
});

test('reference photo with acne (full size and a small copy): moderate acne, no pores', () => {
  // Spot counts measured on the photo (forehead, left cheek, right cheek).
  const full = acneAndPores({
    forehead: { acne: 2, pores: 0.004 },
    left_cheek: { acne: 3, pores: 0.001 },
    right_cheek: { acne: 19, pores: 0.002 },
  });
  assert.equal(full.acne.severity, 'moderate');
  assert.deepEqual(full.acne.zones, ['left_cheek', 'right_cheek']);
  assert.equal(full.pores.present, false);
  const small = acneAndPores({ forehead: { acne: 4, pores: 0 }, left_cheek: { acne: 3, pores: 0 }, right_cheek: { acne: 19, pores: 0 } });
  assert.equal(small.acne.severity, 'moderate');
  assert.deepEqual(small.acne.zones, ['forehead', 'left_cheek', 'right_cheek']);
});

test('clear reference photos (turned head, blush, beard, visible pores) report no acne', () => {
  const measured = [
    { forehead: { acne: 0, pores: 0 }, left_cheek: { acne: 2, pores: 0 }, right_cheek: { acne: 0, pores: 0 } },
    { forehead: { acne: 0, pores: 0 }, left_cheek: { acne: 0, pores: 0 }, right_cheek: { acne: 7, pores: 0 } },
    { forehead: { acne: 0, pores: 0 }, left_cheek: { acne: 1, pores: 0 }, right_cheek: { acne: 0, pores: 0 } },
    { forehead: { acne: 4, pores: 0.028 }, left_cheek: { acne: 0, pores: 0.005 }, right_cheek: { acne: 1, pores: 0.029 } },
  ];
  for (const m of measured) assert.equal(acneAndPores(m).acne.present, false);
});

test('acne severity follows the whole-face spot count', () => {
  const at = (n: number) => acneAndPores({ forehead: { acne: n, pores: 0 }, left_cheek: clear, right_cheek: clear }).acne;
  assert.equal(at(ACNE_MIN_SPOTS - 1).present, false);
  assert.equal(at(ACNE_MIN_SPOTS).severity, 'mild');
  assert.equal(at(ACNE_MODERATE_SPOTS - 1).severity, 'mild');
  assert.equal(at(ACNE_MODERATE_SPOTS).severity, 'moderate');
  assert.equal(at(ACNE_SEVERE_SPOTS).severity, 'severe');
});

test('a zone with only a stray spot or two is not listed for acne', () => {
  const r = acneAndPores({ forehead: { acne: ACNE_MIN_ZONE_SPOTS - 1, pores: 0 }, left_cheek: { acne: 12, pores: 0 }, right_cheek: clear });
  assert.deepEqual(r.acne.zones, ['left_cheek']);
});

// ---- Dark spots and redness ----

/** A w x h mask with the given filled squares [x, y, size]. */
function maskWith(w: number, h: number, squares: [number, number, number][]): Uint8Array {
  const m = new Uint8Array(w * h);
  for (const [x0, y0, size] of squares) {
    for (let y = y0; y < y0 + size; y++) for (let x = x0; x < x0 + size; x++) m[y * w + x] = 1;
  }
  return m;
}

test('countMarks counts separate marks and ignores specks below the minimum size', () => {
  const m = maskWith(200, 200, [[20, 20, 3], [100, 100, 3], [160, 40, 3], [60, 150, 1]]);
  assert.equal(countMarks(m, 200, 200, 6), 3);
});

test('countMarks leaves out a dense field of dots (stubble) but keeps isolated marks', () => {
  const squares: [number, number, number][] = [];
  for (let y = 0; y < 60; y += 5) for (let x = 0; x < 60; x += 5) squares.push([x, y, 3]);
  squares.push([150, 150, 3]);
  const m = maskWith(200, 200, squares);
  assert.equal(countMarks(m, 200, 200, 6, 25, 1), squares.length);
  assert.equal(countMarks(m, 200, 200, 6, 25, 0.03), 1);
});

// Per-zone results measured by measureTexture on the reference photos.
const TEXTURE_REFERENCE = {
  acneCheek: { forehead: { darkSpots: 2, redness: 0 }, left_cheek: { darkSpots: 9, redness: 0 }, right_cheek: { darkSpots: 3, redness: 0 } },
  blush: { forehead: { darkSpots: 0, redness: 0 }, left_cheek: { darkSpots: 0, redness: 0.43 }, right_cheek: { darkSpots: 0, redness: 0.45 } },
  freckles: { forehead: { darkSpots: 0, redness: 0 }, left_cheek: { darkSpots: 0, redness: 0.01 }, right_cheek: { darkSpots: 1, redness: 0.06 } },
  beard: { forehead: { darkSpots: 3, redness: 0 }, left_cheek: { darkSpots: 2, redness: 0 }, right_cheek: { darkSpots: 0, redness: 0 } },
};

test('reference photo with post-acne marks: dark spots on both cheeks, no redness', () => {
  const r = darkSpotsAndRedness(TEXTURE_REFERENCE.acneCheek);
  assert.equal(r.dark_spots.present, true);
  assert.deepEqual(r.dark_spots.zones, ['left_cheek', 'right_cheek']);
  assert.equal(r.redness.present, false);
});

test('reference photo with blushing cheeks: redness on both cheeks, no dark spots', () => {
  const r = darkSpotsAndRedness(TEXTURE_REFERENCE.blush);
  assert.deepEqual(r.redness.zones, ['left_cheek', 'right_cheek']);
  assert.equal(r.dark_spots.present, false);
});

test('freckles and beard stubble below the cheek do not count as dark spots on the cheeks', () => {
  assert.deepEqual(darkSpotsAndRedness(TEXTURE_REFERENCE.freckles).dark_spots.zones, []);
  assert.deepEqual(darkSpotsAndRedness(TEXTURE_REFERENCE.freckles).redness.zones, []);
  assert.deepEqual(darkSpotsAndRedness(TEXTURE_REFERENCE.beard).dark_spots.zones, ['forehead']);
});

test('dark-spot and redness thresholds', () => {
  const at = (darkSpots: number, redness: number) => darkSpotsAndRedness({ left_cheek: { darkSpots, redness } });
  assert.equal(at(DARK_SPOTS_MIN_MARKS - 1, 0).dark_spots.present, false);
  assert.equal(at(DARK_SPOTS_MIN_MARKS, 0).dark_spots.present, true);
  assert.equal(at(0, REDNESS_MIN_DENSITY * 0.9).redness.present, false);
  assert.equal(at(0, REDNESS_MIN_DENSITY).redness.present, true);
});

// ---- Swelling and head turn ----

/** A flat, symmetric face mesh: only the landmarks swelling and head-turn checks read. */
function faceMesh(leftCheekReach = 0.2, rightCheekReach = 0.2, noseX = 0.5) {
  const lm = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0 }));
  const set = (i: number, x: number, y: number) => { lm[i] = { x, y, z: 0, visibility: 0 }; };
  set(6, 0.5, 0.4); set(4, noseX, 0.55);
  set(234, 0.2, 0.5); set(454, 0.8, 0.5);
  set(33, 0.3, 0.4); set(133, 0.42, 0.4); set(263, 0.7, 0.4); set(362, 0.58, 0.4);
  for (const i of [116, 123, 147, 187, 205]) set(i, 0.5 - leftCheekReach, 0.55);
  for (const i of [345, 352, 376, 411, 425]) set(i, 0.5 + rightCheekReach, 0.55);
  return lm;
}

test('an even face shows no swelling', () => {
  const asym = cheekAsymmetry(faceMesh(), 1000, 1000);
  assert.ok(asym !== null && Math.abs(asym) < 1e-9);
  assert.equal(swellingOf(asym).present, false);
});

test('a clearly fuller cheek is reported on that side only', () => {
  const asym = cheekAsymmetry(faceMesh(0.26, 0.2), 1000, 1000);
  assert.ok(asym !== null && asym > SWELLING_MIN_ASYMMETRY);
  assert.deepEqual(swellingOf(asym).zones, ['left_cheek']);
  assert.deepEqual(swellingOf(-asym!).zones, ['right_cheek']);
});

test('normal face asymmetry (ten reference photos all measure under 2%) is not swelling', () => {
  assert.equal(swellingOf(0.019).present, false);
  assert.equal(swellingOf(-0.019).present, false);
  assert.equal(swellingOf(null).present, false);
});

test('the cheek turned away from the camera is the one skipped', () => {
  assert.equal(turnedAwayCheek(faceMesh(), 1000, 1000), null);
  assert.equal(turnedAwayCheek(faceMesh(0.2, 0.2, 0.3), 1000, 1000), 'left_cheek');
  assert.equal(turnedAwayCheek(faceMesh(0.2, 0.2, 0.7), 1000, 1000), 'right_cheek');
});

// MediaPipe logs harmless INFO lines through console.error; only those are filtered out.
test('only MediaPipe INFO lines are treated as harmless console output', () => {
  assert.equal(isMediapipeInfoLine(['INFO: Created TensorFlow Lite XNNPACK delegate for CPU.']), true);
  assert.equal(isMediapipeInfoLine(['Error: Image load failed']), false);
  assert.equal(isMediapipeInfoLine([new Error('INFO: not a string')]), false);
  assert.equal(isMediapipeInfoLine([]), false);
});

test('dark-spot severity is lenient: a few marks are mild, many are moderate or severe', () => {
  const at = (marks: number) => darkSpotsAndRedness({ left_cheek: { darkSpots: marks, redness: 0 } }).dark_spots.severity;
  assert.equal(at(DARK_SPOTS_MIN_MARKS * 3 - 1), 'mild');
  assert.equal(at(DARK_SPOTS_MIN_MARKS * 3), 'moderate');
  assert.equal(at(DARK_SPOTS_MIN_MARKS * 6), 'severe');
});

test('pores reach moderate sooner: visible pores over a zone (about 1.9x, measured) are moderate', () => {
  const at = (k: number) => acneAndPores({ forehead: { acne: 0, pores: PORES_MIN_DENSITY * k }, left_cheek: clear, right_cheek: clear }).pores;
  assert.equal(at(0.9).present, false);
  assert.equal(at(1).severity, 'mild');
  assert.equal(at(1.9).severity, 'moderate');
  assert.equal(at(3).severity, 'severe');
});

test('reference photo with visible pores: moderate pores on the forehead and right cheek, no acne', () => {
  const r = acneAndPores({
    forehead: { acne: 0, pores: 0.028 },
    left_cheek: { acne: 0, pores: 0.005 },
    right_cheek: { acne: 0, pores: 0.029 },
  });
  assert.equal(r.pores.severity, 'moderate');
  assert.deepEqual(r.pores.zones, ['forehead', 'right_cheek']);
  assert.equal(r.acne.present, false);
});

// ---- Cheek sides ----

test('a cheek on the left of the photo is the person\'s own right cheek, and the other way round', () => {
  assert.equal(toPersonSide('left_cheek'), 'right_cheek');
  assert.equal(toPersonSide('right_cheek'), 'left_cheek');
  for (const zone of ['forehead', 'under_eyes', 'nose', 'chin']) assert.equal(toPersonSide(zone), zone);
});

test('findings are reported on the person\'s own cheeks', () => {
  const found = { present: true, severity: 'mild' as const, zones: ['forehead', 'left_cheek'] };
  assert.deepEqual(onPersonSides(found), { present: true, severity: 'mild', zones: ['forehead', 'right_cheek'] });
  assert.deepEqual(found.zones, ['forehead', 'left_cheek']); // the input is not changed
});
