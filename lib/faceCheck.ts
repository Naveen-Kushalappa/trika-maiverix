import type { FaceDetector as FaceDetectorType } from '@mediapipe/tasks-vision';
import type {
  FaceLandmarker as FaceLandmarkerType,
  FaceLandmarkerResult,
  NormalizedLandmark,
} from '@mediapipe/tasks-vision';
import { countFaces } from './faceCount.ts';

/**
 * MediaPipe's engine prints progress lines such as "INFO: Created TensorFlow Lite XNNPACK delegate
 * for CPU." through console.error. Next's dev tools count every console.error as an Issue, so each
 * photo showed "2 Issues" for two harmless lines.
 */
export function isMediapipeInfoLine(args: readonly unknown[]): boolean {
  return typeof args[0] === 'string' && args[0].startsWith('INFO: ');
}

// Drop only those INFO lines, once, in the browser; every other error still gets through.
if (typeof window !== 'undefined' && !(window as { __mpInfoFiltered?: boolean }).__mpInfoFiltered) {
  (window as { __mpInfoFiltered?: boolean }).__mpInfoFiltered = true;
  const original = console.error;
  console.error = (...args: unknown[]) => {
    if (isMediapipeInfoLine(args)) return;
    original.apply(console, args);
  };
}

// The engine files come from the CDN, so the version in the address must be the installed one
// (package-lock pins 1.4.0). A moving `@latest` could change the engine under a running demo.
const MEDIAPIPE_WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm';

// ponytail: singleton detectors — one per model, reinstantiate if multi-user SSR ever needed
let detector: FaceDetectorType | null = null;
let landmarker: FaceLandmarkerType | null = null;

async function getDetector(): Promise<FaceDetectorType> {
  if (detector) return detector;
  const { FaceDetector, FilesetResolver } = await import('@mediapipe/tasks-vision');
  const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
  detector = await FaceDetector.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite',
    },
    runningMode: 'IMAGE',
  });
  return detector;
}

async function getLandmarker(): Promise<FaceLandmarkerType> {
  if (landmarker) return landmarker;
  const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
  const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
  landmarker = await FaceLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
    },
    // A photo is a single still image. VIDEO mode keeps tracking state between calls and needs
    // timestamps that always increase, so the second photo of a session came back empty or failed.
    runningMode: 'IMAGE',
    numFaces: 1,
    minFaceDetectionConfidence: 0.5,
    minFacePresenceConfidence: 0.5,
    outputFaceBlendshapes: false,
    outputFacialTransformationMatrixes: false,
  });
  return landmarker;
}

function fileToImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image load failed')); };
    img.src = url;
  });
}

export type FaceCheckResult =
  | { ok: true }
  | { ok: false; reason: 'no_face' | 'multiple_faces' };

export async function checkFace(file: File): Promise<FaceCheckResult> {
  const det = await getDetector();
  const img = await fileToImage(file);
  const { detections } = det.detect(img);
  // The raw list can hold the same face twice or a weak background hit: count real faces only.
  const faces = countFaces(detections);
  if (faces === 0) return { ok: false, reason: 'no_face' };
  if (faces > 1) return { ok: false, reason: 'multiple_faces' };
  return { ok: true };
}

/** Skin analysis output derived from face landmarks + client-side pixel sampling. */
export type SkinAnalysis = {
  skin_type: 'oily' | 'dry' | 'combination' | 'normal';
  skin_color: string;
  acne: { present: boolean; severity: 'mild' | 'moderate' | 'severe'; zones: string[] };
  pores: { present: boolean; severity: 'mild' | 'moderate' | 'severe'; zones: string[] };
  dark_spots: { present: boolean; severity: 'mild' | 'moderate' | 'severe'; zones: string[] };
  redness: { present: boolean; severity: 'mild' | 'moderate' | 'severe'; zones: string[] };
  swellness: { present: boolean; severity: 'mild' | 'moderate' | 'severe'; zones: string[] };
  confidence: 'low' | 'medium' | 'high';
};

/** MediaPipe Face Mesh landmark index ranges that cover broader facial zones for reliable skin analysis.
 *  Expanded zones average over more landmarks to avoid hair/shadow/single-pixel artifacts.
 *  Order prioritized: forehead > cheeks (most reliable for skin tone) > nose/chin.
 */
export const ZONE_LANDMARKS: Record<string, number[]> = {
  // Forehead: wide band across upper face, avoids hairline edges
  forehead: [10, 338, 297, 332, 284, 251, 389, 356, 365, 374, 380, 388],
  // Cheeks: mid-cheek bone area only — excludes jawline, chin, neck and under-eye.
  // These are the bare skin points where acne / pores / dark spots actually appear.
  left_cheek: [234, 93, 132, 58],
  right_cheek: [454, 323, 361, 288],
  // Nose: expanded to cover full nose including tip, bridge and sides
  nose: [1, 2, 98, 327, 298, 330, 338, 345, 352, 360, 368, 376, 384],
  // Lips: upper and lower lip areas for color analysis
  lips: [13, 14, 15, 16, 27, 28, 29, 30, 38, 39, 40, 41],
  // Chin and jawline: expanded to cover full chin area and jawline for beard detection
  chin: [152, 148, 176, 182, 190, 202, 212, 222, 228, 232, 238, 246, 252, 258, 264, 270],
  // Under eyes: for dark circles / redness assessment
  under_eyes: [223, 224, 443, 444],
  // T-zone: forehead + nose bridge + chin (for oiliness)
  t_zone: [10, 338, 1, 2, 98, 327, 298, 152, 148, 176, 182, 190, 202, 212, 222, 228, 232, 238, 246, 252, 258, 264, 270],
};

/** Detect beard/mustache presence by checking if chin/nose/lips zones are dark.
 *  Bearded males have dark facial hair in chin/jawline and upper-lip areas,
 *  which would contaminate skin-color sampling. Returns true when beard is likely present.
 */
function hasBeardOrMustache(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  width: number,
  height: number,
  zonePoints: Record<string, NormalizedLandmark[]>,
): boolean {
  const beardZones = ['chin', 'nose', 'lips'];
  let darkCount = 0;
  for (const zone of beardZones) {
    const pts = zonePoints[zone];
    if (!pts || pts.length === 0) continue;
    let sampled = 0;
    let dark = 0;
    for (const p of pts) {
      const px = Math.round(p.x * width);
      const py = Math.round(p.y * height);
      if (px < 0 || px >= width || py < 0 || py >= height) continue;
      try {
        const d = ctx.getImageData(px, py, 1, 1).data;
        const lum = 0.299 * d[0] + 0.587 * d[1] + 0.114 * d[2];
        sampled++;
        if (lum < 60) dark++;
      } catch {}
    }
    if (sampled > 0 && dark / sampled > 0.5) darkCount++;
  }
  // If 2+ of the 3 beard zones are dark, classify as bearded
  return darkCount >= 2;
}

/** Average RGB sampled across a small patch around each landmark point of a zone.
 *  Sampling a small neighbourhood (and dropping extreme dark outliers like hair
 *  follicles/shadows) makes skin-tone estimation far more robust than single-pixel
 *  sampling — especially on fair skin where one hair pixel can drag the average
 *  down into the "dark" bucket.
 */
function zoneAverageColor(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  width: number,
  height: number,
  points: NormalizedLandmark[],
): { r: number; g: number; b: number } | null {
  const patchRadius = 2;
  const samples: { r: number; g: number; b: number; lum: number }[] = [];
  for (const p of points) {
    const cx = Math.round(p.x * width);
    const cy = Math.round(p.y * height);
    for (let dy = -patchRadius; dy <= patchRadius; dy++) {
      for (let dx = -patchRadius; dx <= patchRadius; dx++) {
        const px = cx + dx;
        const py = cy + dy;
        if (px < 0 || px >= width || py < 0 || py >= height) continue;
        try {
          const d = ctx.getImageData(px, py, 1, 1).data;
          const lum = 0.299 * d[0] + 0.587 * d[1] + 0.114 * d[2];
          samples.push({ r: d[0], g: d[1], b: d[2], lum });
        } catch {
          // off-canvas or unreadable pixel — skip
        }
      }
    }
  }
  if (samples.length === 0) return null;

  // Drop extreme dark outliers (hair/eyebrow/shadow pixels) that skew fair skin.
  samples.sort((a, b) => a.lum - b.lum);
  const drop = Math.floor(samples.length * 0.2); // drop lowest 20%
  const kept = samples.slice(drop);
  const count = kept.length;
  const r = kept.reduce((s, x) => s + x.r, 0) / count;
  const g = kept.reduce((s, x) => s + x.g, 0) / count;
  const b = kept.reduce((s, x) => s + x.b, 0) / count;
  return { r, g, b };
}

// ---- Skin colour ----------------------------------------------------------------------------
//
// The person's skin tone in CIELAB, measured on bare-skin landmarks only (centre forehead and
// mid-cheeks), away from hair, brows, eyes, lips, beard and the face outline. Each landmark
// gets a patch sized to the face and the shadow/highlight tails are trimmed. It is the
// reference the spot and redness checks compare against (measureTexture). The skin_color
// label itself comes from classifySkinColor below.

/** Bare-skin landmarks used for the skin-tone measurement (MediaPipe Face Mesh indices). */
export const SKIN_TONE_LANDMARKS: Record<'forehead' | 'left_cheek' | 'right_cheek', number[]> = {
  // Centre forehead and glabella, below the hairline and between the brows.
  forehead: [9, 151, 108, 337, 69, 299],
  // Mid-cheek, below the eye and away from the nose fold and jaw outline.
  left_cheek: [50, 101, 118, 117, 123, 205, 36, 187],
  right_cheek: [280, 330, 347, 346, 352, 425, 266, 411],
};

export type SkinToneMeasure = { L: number; a: number; b: number; ita: number };

function srgbToLinear(c: number): number {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

/** sRGB (0-255) to CIELAB, D65 white. */
export function rgbToLab(r: number, g: number, b: number): { L: number; a: number; b: number } {
  const R = srgbToLinear(r);
  const G = srgbToLinear(g);
  const B = srgbToLinear(b);
  const x = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047;
  const y = 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);
  return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
}

/** Individual Typology Angle in degrees: high for light skin, low or negative for deep skin. */
export function itaOf(L: number, b: number): number {
  return (Math.atan2(L - 50, Math.max(b, 0.001)) * 180) / Math.PI;
}

/** Classify sampled skin colour into human skin-tone buckets. */
export function classifySkinColor(r: number, g: number, b: number): string {
  // Guard against 0–1 normalized RGB inputs
  if (r <= 1 && g <= 1 && b <= 1 && (r > 0 || g > 0 || b > 0)) {
    r *= 255;
    g *= 255;
    b *= 255;
  }

  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  const warmth = r / Math.max(1, (g + b) / 2);

  // Human skin tone buckets with balanced thresholds:
  // White: very light with warm undertones
  // Fair: light with balanced/cool undertones (user's "fair" is our "fair")
  // Medium: average
  // Light-dark: slightly darker than medium
  // Dark: deeper skin tones
  if (lum > 145 && warmth > 1) return 'fair';   // more generous: fair skin shouldn't fall to dark
  if (lum > 110 || warmth > 0.9) return 'dusky';                  // lowered from 145// lowered from 115
  return 'dark';
}

/** Trimmed mean Lab of one zone: drops the darkest 25% (hair, pores, shadow) and brightest 10% (shine). */
function zoneTone(pixels: { L: number; a: number; b: number }[]): SkinToneMeasure | null {
  if (pixels.length < 10) return null;
  const sorted = [...pixels].sort((p, q) => p.L - q.L);
  const kept = sorted.slice(Math.floor(sorted.length * 0.25), Math.ceil(sorted.length * 0.9));
  const n = kept.length;
  const L = kept.reduce((s, p) => s + p.L, 0) / n;
  const a = kept.reduce((s, p) => s + p.a, 0) / n;
  const b = kept.reduce((s, p) => s + p.b, 0) / n;
  return { L, a, b, ita: itaOf(L, b) };
}

/**
 * Measures skin tone on the bare-skin landmarks. The result is the zone with the median ITA,
 * so one zone in shadow or under hair does not decide it. Null when no zone could be read.
 */
export function measureSkinTone(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  width: number,
  height: number,
  lm: NormalizedLandmark[],
): SkinToneMeasure | null {
  // Patch size follows the face width (outer face points 234 and 454).
  const left = lm[234];
  const right = lm[454];
  const faceWidth = left && right ? Math.hypot((right.x - left.x) * width, (right.y - left.y) * height) : width * 0.4;
  const radius = Math.max(2, Math.round(faceWidth * 0.02));

  // One read of the face's bounding box instead of one getImageData call per pixel.
  const xs = lm.map(p => p.x * width);
  const ys = lm.map(p => p.y * height);
  const x0 = Math.max(0, Math.floor(Math.min(...xs)));
  const y0 = Math.max(0, Math.floor(Math.min(...ys)));
  const x1 = Math.min(width, Math.ceil(Math.max(...xs)) + 1);
  const y1 = Math.min(height, Math.ceil(Math.max(...ys)) + 1);
  if (x1 <= x0 || y1 <= y0) return null;
  const box = ctx.getImageData(x0, y0, x1 - x0, y1 - y0);
  const boxW = x1 - x0;

  const tones: SkinToneMeasure[] = [];
  for (const indices of Object.values(SKIN_TONE_LANDMARKS)) {
    const pixels: { L: number; a: number; b: number }[] = [];
    for (const i of indices) {
      const p = lm[i];
      if (!p) continue;
      const cx = Math.round(p.x * width);
      const cy = Math.round(p.y * height);
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const px = cx + dx;
          const py = cy + dy;
          if (px < x0 || px >= x1 || py < y0 || py >= y1) continue;
          const o = ((py - y0) * boxW + (px - x0)) * 4;
          pixels.push(rgbToLab(box.data[o], box.data[o + 1], box.data[o + 2]));
        }
      }
    }
    const t = zoneTone(pixels);
    if (t) tones.push(t);
  }
  if (tones.length === 0) return null;
  tones.sort((p, q) => p.ita - q.ita);
  return tones[Math.floor(tones.length / 2)];
}

// ---- Acne, pores, dark spots and redness (texture) -----------------------------------------
//
// All four are read from the same bare-skin zones (the area enclosed by each zone's landmarks),
// resampled so every face is the same width in pixels. Each skin pixel is compared with its own surroundings (or, for redness, with this
// person's usual skin), and counts for at most ONE finding, checked in this order:
//   acne       = a small red spot: the 3x3 redness (CIELAB a*) stands above the 21x21 redness;
//   redness    = a wide red area, at least the size of a big pimple: the 25x25 redness stands
//                above this person's usual redness, and the area is not darker than the skin
//                (so a dark spot is never redness);
//   dark spots = a brown/black mark: the 7x7 area is darker than the 25x25 area and NOT redder
//                than it (so a red mark is never a dark spot);
//   pores      = a tiny dark pit that is not red and not inside a larger dark area.
// Hair, beard, brows, deep shadow and shine are left out by colour (see isSkin).

/**
 * Landmarks for texture: each zone is the area they enclose. Wider than the skin-colour set,
 * covering the whole forehead and the upper, outer and lower cheek, still away from eyes, nose,
 * lips and the jaw outline. Pixels near hair or beard are skipped (see measureTexture).
 */
export const TEXTURE_LANDMARKS: Record<'forehead' | 'left_cheek' | 'right_cheek', number[]> = {
  // Mid and upper forehead only: points next to the brows pick up brow hairs.
  forehead: [151, 108, 337, 69, 299, 10, 109, 338, 67, 297],
  // Upper, outer and lower cheek, down beside the mouth corner (where post-acne marks sit), but
  // above the jawline (stubble) and away from the lips.
  left_cheek: [50, 101, 118, 117, 123, 205, 36, 187, 207, 147, 213, 192, 116, 111, 216, 212, 214, 202],
  right_cheek: [280, 330, 347, 346, 352, 425, 266, 411, 427, 376, 433, 416, 345, 340, 436, 432, 434, 422],
};

export type TextureZone = keyof typeof TEXTURE_LANDMARKS;
/**
 * Share (0-1) of a zone's skin pixels that show pores or redness, and the number of separate
 * red spots (acne) and dark marks in it (a share is the wrong measure for a few small scattered
 * spots).
 */
export type ZoneTexture = { acne: number; pores: number; darkSpots: number; redness: number };

export type TextureOptions = {
  /** 3x3 a* above the 21x21 a* by this much is an acne pixel. */
  acneDelta: number;
  /** L* below the 5x5 mean by this much is a pore pit. */
  pitDelta: number;
  /** 7x7 L* below the 25x25 L* by this much is a dark-spot pixel. */
  darkDelta: number;
  /** 25x25 a* above the person's usual a* by this much is a redness pixel. */
  rednessDelta: number;
  /** Mean fine-texture (5x5 L* variance) over 25x25 above this is hair, not skin. */
  hairTexture: number;
  /**
   * A dark mark whose surroundings (MARK_CROWD_RADIUS) are more than this share dark is part
   * of a field of dots (beard stubble, freckle-dense shade), not a separate spot.
   */
  markCrowding: number;
};

export const DEFAULT_TEXTURE_OPTIONS: TextureOptions = { acneDelta: 2.5, pitDelta: 2, darkDelta: 2.5, rednessDelta: 6, hairTexture: 12, markCrowding: 0.03 };

/** Faces are resampled to this width before texture is read, so the thresholds hold at any photo size. */
const TEXTURE_FACE_WIDTH = 600;
/** Window half-sizes, in resampled pixels (600 px face width). */
const SPOT_RADIUS = 1; // 3x3: one small spot
const PIT_RADIUS = 2; // 5x5: around a pore
const MARK_RADIUS = 3; // 7x7: one dark mark
const LOCAL_RADIUS = 10; // 21x21: surroundings of a small spot
const BROAD_RADIUS = 12; // 25x25: a big pimple / a patch of redness, and surroundings of a mark
/**
 * A dark mark may redden by at most this share of how much it darkens. Brown moles measured 0.5,
 * red acne marks about 2, so the line sits between them.
 */
const DARK_MAX_RED_SHARE = 0.75;
/**
 * Redness is a colour judgment, so it is only read on skin within this much L* of the person's
 * lit skin: deep shade (often warm-lit) and hair lying over the cheek both look redder than
 * they are.
 */
const REDNESS_MAX_SHADE = 15;
/** A pixel is skipped when more than this share of its 25x25 surroundings is not skin (hair, beard, brow, edge). */
const MAX_NON_SKIN_SHARE = 0.15;
/** Largest a*b* (hue and saturation) distance from the person's skin colour that still counts as skin. */
const SKIN_COLOUR_TOLERANCE = 14;

/**
 * Acne is counted in separate red spots over the whole face, like a dermatologist's lesion
 * count: fewer than ACNE_MIN_SPOTS is not acne, then mild, moderate from ACNE_MODERATE_SPOTS,
 * severe from ACNE_SEVERE_SPOTS. Calibrated on the reference photos: the acne-prone face has
 * 24-26 spots (at full size and as a small copy), every clear face 7 or fewer.
 */
export const ACNE_MIN_SPOTS = 10;
export const ACNE_MODERATE_SPOTS = 20;
export const ACNE_SEVERE_SPOTS = 50;
/** A zone with at least this many spots is listed as an acne zone. */
export const ACNE_MIN_ZONE_SPOTS = 3;
/** A red spot is at least this many connected pixels at the texture scale. */
const MIN_ACNE_SPOT_PIXELS = 4;
/** Share of a zone's skin pixels that must be pore pits for the zone to count. */
export const PORES_MIN_DENSITY = 0.015;
/** Redness is a broad flush or a big inflamed patch, so it needs a larger share than spots. */
export const REDNESS_MIN_DENSITY = 0.1;
/** Separate dark marks in a zone for it to count (see MIN_MARK_PIXELS). */
export const DARK_SPOTS_MIN_MARKS = 3;
/** A dark mark is at least this many connected pixels at the texture scale (about 1 mm). */
const MIN_MARK_PIXELS = 6;

/** Radius (texture-scale pixels, about 4 mm) of the area checked for crowding around a mark. */
const MARK_CROWD_RADIUS = 25;

/**
 * Number of 4-connected groups of at least minSize set cells in a w x h mask, leaving out groups
 * whose surroundings (a square of radius crowdRadius around their centre) are more than
 * maxCrowding set: those are part of a dense field of dots, not separate marks.
 */
export function countMarks(
  mask: Uint8Array, w: number, h: number, minSize: number,
  crowdRadius = MARK_CROWD_RADIUS, maxCrowding = 1,
): number {
  const crowd = integralOfRect(Float64Array.from(mask), w, h);
  const W = w + 1;
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  let marks = 0;
  for (let start = 0; start < w * h; start++) {
    if (!mask[start] || seen[start]) continue;
    let size = 0, sumX = 0, sumY = 0;
    seen[start] = 1;
    stack.push(start);
    while (stack.length > 0) {
      const k = stack.pop()!;
      size++;
      const x = k % w;
      sumX += x;
      sumY += (k - x) / w;
      const next = [x > 0 ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w];
      for (const n of next) {
        if (n >= 0 && n < w * h && mask[n] && !seen[n]) { seen[n] = 1; stack.push(n); }
      }
    }
    if (size < minSize) continue;
    const cx = Math.round(sumX / size), cy = Math.round(sumY / size);
    const x0 = Math.max(0, cx - crowdRadius), y0 = Math.max(0, cy - crowdRadius);
    const x1 = Math.min(w, cx + crowdRadius + 1), y1 = Math.min(h, cy + crowdRadius + 1);
    const dark = crowd[y1 * W + x1] - crowd[y0 * W + x1] - crowd[y1 * W + x0] + crowd[y0 * W + x0];
    if (dark / ((x1 - x0) * (y1 - y0)) <= maxCrowding) marks++;
  }
  return marks;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const s = [...values].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
}

/** Summed-area table of a w x h grid. */
function integralOfRect(grid: Float64Array, w: number, h: number): Float64Array {
  const W = w + 1;
  const integral = new Float64Array(W * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += grid[y * w + x];
      integral[(y + 1) * W + (x + 1)] = integral[y * W + (x + 1)] + row;
    }
  }
  return integral;
}

/** Mean of the (2r+1)^2 window centred on (x, y) of a w-wide grid; the caller keeps it inside. */
function rectMean(integral: Float64Array, w: number, x: number, y: number, r: number): number {
  const W = w + 1;
  const x0 = x - r, y0 = y - r, x1 = x + r + 1, y1 = y + r + 1;
  return (integral[y1 * W + x1] - integral[y0 * W + x1] - integral[y1 * W + x0] + integral[y0 * W + x0]) / ((2 * r + 1) * (2 * r + 1));
}

/** In the photo, a face side narrower than this share of the other side is turned away. */
const MIN_VISIBLE_SIDE_RATIO = 0.6;

/**
 * The cheek turned away from the camera, when the head is turned enough that it cannot be read:
 * the photo width from the nose tip to that side's face edge is much smaller than the other.
 */
export function turnedAwayCheek(lm: NormalizedLandmark[], width: number, height: number): 'left_cheek' | 'right_cheek' | null {
  const nose = lm[4], leftEdge = lm[234], rightEdge = lm[454];
  if (!nose || !leftEdge || !rightEdge) return null;
  const l = Math.hypot((nose.x - leftEdge.x) * width, (nose.y - leftEdge.y) * height);
  const r = Math.hypot((nose.x - rightEdge.x) * width, (nose.y - rightEdge.y) * height);
  if (l < r * MIN_VISIBLE_SIDE_RATIO) return 'left_cheek';
  if (r < l * MIN_VISIBLE_SIDE_RATIO) return 'right_cheek';
  return null;
}

/** Convex hull (monotone chain) of 2D points, counter-clockwise. */
function convexHull(points: { x: number; y: number }[]): { x: number; y: number }[] {
  const p = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  if (p.length < 3) return p;
  const cross = (o: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: { x: number; y: number }[] = [];
  for (const q of p) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop();
    lower.push(q);
  }
  const upper: { x: number; y: number }[] = [];
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop();
    upper.push(q);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

function insidePolygon(x: number, y: number, poly: { x: number; y: number }[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** One zone resampled to the texture scale: Lab grids of its bounding box and its outline. */
type ZoneImage = {
  w: number;
  h: number;
  L: Float64Array;
  a: Float64Array;
  b: Float64Array;
  outline: { x: number; y: number }[];
  /** Typical lightness of skin-coloured pixels in this zone: a shaded side of the face is darker. */
  usualL: number;
};

/** Texture findings as pixel shares per bare-skin zone. */
export function measureTexture(
  source: CanvasImageSource,
  width: number,
  height: number,
  lm: NormalizedLandmark[],
  /** The person's skin colour (from measureSkinTone); null to use the median of all zones. */
  reference: { L: number; a: number; b: number } | null = null,
  options: TextureOptions = DEFAULT_TEXTURE_OPTIONS,
): Record<TextureZone, ZoneTexture> {
  const left = lm[234];
  const right = lm[454];
  const faceWidth = left && right ? Math.hypot((right.x - left.x) * width, (right.y - left.y) * height) : width * 0.4;
  const scale = TEXTURE_FACE_WIDTH / Math.max(1, faceWidth);
  const hidden = turnedAwayCheek(lm, width, height);

  // 1. Each zone is the area enclosed by its landmarks. Read its bounding box (plus room for the
  //    widest window) once, resampled to the texture scale, as L*, a*, b* grids.
  const zones = {} as Record<TextureZone, ZoneImage | null>;
  for (const [zone, indices] of Object.entries(TEXTURE_LANDMARKS) as [TextureZone, number[]][]) {
    // A cheek turned away from the camera is not read: it shows the nose, the edge or background.
    const pts = indices.map(i => lm[i]).filter((p): p is NormalizedLandmark => p != null);
    if (zone === hidden || pts.length < 3) { zones[zone] = null; continue; }
    const pad = BROAD_RADIUS / scale;
    const sx = Math.max(0, Math.min(...pts.map(p => p.x * width)) - pad);
    const sy = Math.max(0, Math.min(...pts.map(p => p.y * height)) - pad);
    const ex = Math.min(width, Math.max(...pts.map(p => p.x * width)) + pad);
    const ey = Math.min(height, Math.max(...pts.map(p => p.y * height)) + pad);
    const w = Math.round((ex - sx) * scale);
    const h = Math.round((ey - sy) * scale);
    if (w < 2 * BROAD_RADIUS + 1 || h < 2 * BROAD_RADIUS + 1) { zones[zone] = null; continue; }
    const canvas = new OffscreenCanvas(w, h);
    const zctx = canvas.getContext('2d', { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D;
    zctx.drawImage(source, sx, sy, ex - sx, ey - sy, 0, 0, w, h);
    const d = zctx.getImageData(0, 0, w, h).data;
    const L = new Float64Array(w * h), a = new Float64Array(w * h), b = new Float64Array(w * h);
    for (let k = 0; k < w * h; k++) {
      const lab = rgbToLab(d[k * 4], d[k * 4 + 1], d[k * 4 + 2]);
      L[k] = lab.L;
      a[k] = lab.a;
      b[k] = lab.b;
    }
    const outline = convexHull(pts.map(p => ({ x: (p.x * width - sx) * scale, y: (p.y * height - sy) * scale })));
    zones[zone] = { w, h, L, a, b, outline, usualL: 0 };
  }

  // 2. What this person's skin looks like. A pixel is skin when it is close to it in lightness
  //    and in hue, which leaves out hair of any colour, beard, brows, deep shadow and shine.
  const read = Object.values(zones).filter((z): z is ZoneImage => z != null);
  let ref = reference;
  if (!ref) {
    const sL: number[] = [], sA: number[] = [], sB: number[] = [];
    for (const z of read) for (let k = 0; k < z.L.length; k += 5) { sL.push(z.L[k]); sA.push(z.a[k]); sB.push(z.b[k]); }
    ref = { L: median(sL), a: median(sA), b: median(sB) };
  }
  const r = ref;
  const skinHue = (z: ZoneImage, k: number) => Math.hypot(z.a[k] - r.a, z.b[k] - r.b) < SKIN_COLOUR_TOLERANCE;
  // Lightness is judged against the zone's own skin, so a cheek in shadow still counts as skin.
  for (const z of read) {
    const zl: number[] = [];
    for (let y = 0; y < z.h; y += 2) for (let x = 0; x < z.w; x += 2) {
      const k = y * z.w + x;
      if (skinHue(z, k) && insidePolygon(x, y, z.outline)) zl.push(z.L[k]);
    }
    z.usualL = zl.length > 0 ? median(zl) : r.L;
  }
  const isSkin = (z: ZoneImage, k: number) => z.L[k] > z.usualL - 25 && z.L[k] < z.usualL + 20 && skinHue(z, k);
  // The person's usual redness, over the skin of all zones: redness is measured against it.
  const skinA: number[] = [];
  for (const z of read) for (let k = 0; k < z.L.length; k += 5) if (isSkin(z, k)) skinA.push(z.a[k]);
  const usualA = skinA.length > 0 ? median(skinA) : r.a;

  // 3. Sort each skin pixel inside the zone into at most one finding.
  const out = {} as Record<TextureZone, ZoneTexture>;
  for (const zone of Object.keys(TEXTURE_LANDMARKS) as TextureZone[]) {
    const z = zones[zone];
    let skin = 0, pores = 0, redness = 0;
    const darkMask = z ? new Uint8Array(z.w * z.h) : new Uint8Array(0);
    const acneMask = z ? new Uint8Array(z.w * z.h) : new Uint8Array(0);
    if (z) {
      const { w, h } = z;
      const notSkin = new Float64Array(w * h);
      for (let k = 0; k < w * h; k++) notSkin[k] = isSkin(z, k) ? 0 : 1;
      const iN = integralOfRect(notSkin, w, h);
      // Lightness and redness summed over skin pixels only, so nearby hair (red hair especially)
      // or a shadow edge does not shift what the surroundings look like.
      const skinL = new Float64Array(w * h), skinRed = new Float64Array(w * h);
      for (let k = 0; k < w * h; k++) if (!notSkin[k]) { skinL[k] = z.L[k]; skinRed[k] = z.a[k]; }
      const iSL = integralOfRect(skinL, w, h), iSA = integralOfRect(skinRed, w, h);
      const skinMean = (it: Float64Array, x: number, y: number, rad: number) =>
        rectMean(it, w, x, y, rad) / Math.max(1e-6, 1 - rectMean(iN, w, x, y, rad));
      const iL = integralOfRect(z.L, w, h);
      const iA = integralOfRect(z.a, w, h);
      const mean = (it: Float64Array, x: number, y: number, rad: number) => rectMean(it, w, x, y, rad);
      // Fine texture: L* variance over 5x5. Hair is a field of strands (high everywhere); skin,
      // even shaded or with spots, is smooth over most of a 25x25 area.
      const L2 = new Float64Array(w * h);
      for (let k = 0; k < w * h; k++) L2[k] = z.L[k] * z.L[k];
      const iL2 = integralOfRect(L2, w, h);
      const fine = new Float64Array(w * h);
      for (let y = PIT_RADIUS; y < h - PIT_RADIUS; y++) {
        for (let x = PIT_RADIUS; x < w - PIT_RADIUS; x++) {
          const m = mean(iL, x, y, PIT_RADIUS);
          fine[y * w + x] = mean(iL2, x, y, PIT_RADIUS) - m * m;
        }
      }
      const iF = integralOfRect(fine, w, h);
      for (let y = BROAD_RADIUS; y < h - BROAD_RADIUS; y++) {
        for (let x = BROAD_RADIUS; x < w - BROAD_RADIUS; x++) {
          if (!insidePolygon(x, y, z.outline)) continue;
          const k = y * w + x;
          // Hair, beard, brows or an edge nearby: their strands would look like marks.
          if (mean(iN, x, y, BROAD_RADIUS) > MAX_NON_SKIN_SHARE) continue;
          if (mean(iF, x, y, BROAD_RADIUS) > options.hairTexture) continue;
          const L = z.L[k];
          const lBroad = skinMean(iSL, x, y, BROAD_RADIUS);
          const aBroad = skinMean(iSA, x, y, BROAD_RADIUS);
          const lMark = mean(iL, x, y, MARK_RADIUS);
          const darkening = lBroad - lMark;
          const reddening = mean(iA, x, y, MARK_RADIUS) - aBroad;
          // Dark, not red: the mark reddens by less than DARK_MAX_RED_SHARE of how much it
          // darkens (brown/black marks). A red mark reddens more than it darkens.
          const isDarkMark = darkening > options.darkDelta && L < lBroad - options.darkDelta && reddening < darkening * DARK_MAX_RED_SHARE;
          if (!isSkin(z, k)) {
            // Too dark for skin but skin-coloured: the core of a mole or dark mark.
            if (!skinHue(z, k) || L >= z.usualL - 25) continue;
            skin++;
            if (isDarkMark) darkMask[k] = 1;
            continue;
          }
          skin++;
          const spotRedness = mean(iA, x, y, SPOT_RADIUS) - mean(iA, x, y, LOCAL_RADIUS);
          if (spotRedness > options.acneDelta) { acneMask[k] = 1; continue; }
          if (aBroad - usualA > options.rednessDelta && lMark > lBroad - options.darkDelta / 2 && L > r.L - REDNESS_MAX_SHADE) { redness++; continue; }
          if (isDarkMark) { darkMask[k] = 1; continue; }
          if (spotRedness > options.acneDelta / 2) continue; // faintly red: none of the others
          const near = mean(iL, x, y, PIT_RADIUS);
          if (L < near - options.pitDelta && near > mean(iL, x, y, LOCAL_RADIUS) - options.pitDelta) pores++;
        }
      }
    }
    const darkSpots = z ? countMarks(darkMask, z.w, z.h, MIN_MARK_PIXELS, MARK_CROWD_RADIUS, options.markCrowding) : 0;
    const acne = z ? countMarks(acneMask, z.w, z.h, MIN_ACNE_SPOT_PIXELS) : 0;
    out[zone] = skin > 0
      ? { acne, pores: pores / skin, darkSpots, redness: redness / skin }
      : { acne: 0, pores: 0, darkSpots: 0, redness: 0 };
  }
  return out;
}

type Finding = { present: boolean; severity: 'mild' | 'moderate' | 'severe'; zones: string[] };

/** A zone this many times over its threshold is moderate; below it, mild. */
const MODERATE_RATIO = 3;
/** A zone this many times over its threshold is severe. */
const SEVERE_RATIO = 6;

/**
 * Score for a zone `ratio` times over its threshold. Lenient on purpose: a finding is mild until
 * it is clearly strong (MODERATE_RATIO), and severe only when it is far over (SEVERE_RATIO).
 */
function overThreshold(ratio: number, moderateRatio = MODERATE_RATIO, severeRatio = SEVERE_RATIO): number {
  if (ratio >= severeRatio) return 0.8;
  if (ratio >= moderateRatio) return 0.5;
  return 0.3;
}

/**
 * Pores grow in severity sooner than the other findings: visible pores over a whole zone
 * (about 1.5x the threshold) already read as moderate. Calibrated on a photo with clearly
 * visible forehead and cheek pores, which measured about 1.9x.
 */
const PORES_MODERATE_RATIO = 1.5;
const PORES_SEVERE_RATIO = 3;

/** One finding from the zones' shares, given which zones may count. */
function findingOf(
  zones: [string, number][], threshold: number,
  moderateRatio = MODERATE_RATIO, severeRatio = SEVERE_RATIO,
): Finding {
  let score = 0;
  const hit: string[] = [];
  for (const [zone, share] of zones) {
    const ratio = share / threshold;
    if (ratio < 1) continue;
    hit.push(zone);
    score = Math.max(score, overThreshold(ratio, moderateRatio, severeRatio));
  }
  return { present: present(score), severity: severity(score), zones: hit };
}

/**
 * Acne and pores findings from per-zone texture (acne: red spot count; pores: share of skin).
 * Acne goes by the whole face's spot count; its zones are those with ACNE_MIN_ZONE_SPOTS or more.
 * A zone listed for acne is never also listed for pores.
 */
export function acneAndPores(texture: Record<string, { acne: number; pores: number }>): { acne: Finding; pores: Finding } {
  const entries = Object.entries(texture);
  const spots = entries.reduce((n, [, t]) => n + t.acne, 0);
  let acne: Finding = { present: false, severity: 'mild', zones: [] };
  if (spots >= ACNE_MIN_SPOTS) {
    const sev = spots >= ACNE_SEVERE_SPOTS ? 'severe' : spots >= ACNE_MODERATE_SPOTS ? 'moderate' : 'mild';
    acne = { present: true, severity: sev, zones: entries.filter(([, t]) => t.acne >= ACNE_MIN_ZONE_SPOTS).map(([z]) => z) };
  }
  const poresZones = entries
    .filter(([z]) => !acne.zones.includes(z))
    .map(([z, t]): [string, number] => [z, t.pores]);
  return { acne, pores: findingOf(poresZones, PORES_MIN_DENSITY, PORES_MODERATE_RATIO, PORES_SEVERE_RATIO) };
}

/** Dark spots and redness findings from per-zone texture. */
export function darkSpotsAndRedness(texture: Record<string, { darkSpots: number; redness: number }>): {
  dark_spots: Finding;
  redness: Finding;
} {
  const entries = Object.entries(texture);
  return {
    dark_spots: findingOf(entries.map(([z, t]) => [z, t.darkSpots]), DARK_SPOTS_MIN_MARKS),
    redness: findingOf(entries.map(([z, t]) => [z, t.redness]), REDNESS_MIN_DENSITY),
  };
}

// ---- Swelling -------------------------------------------------------------------------------
//
// Swelling is a shape question, not a colour one, so it is read from the 3D face mesh: how far
// each mid-cheek sits out from the nose line, divided by the width of the eye on the same side.
// Dividing by the eye cancels most of a head turn (the far side shrinks in both). Only mid-cheek
// points are used, never the lips, jaw or neck.

/** Mid-cheek points on the cheekbone and below it, per side (same sides as TEXTURE_LANDMARKS). */
const SWELLING_CHEEK = { left_cheek: [116, 123, 147, 187, 205], right_cheek: [345, 352, 376, 411, 425] };
/** Eye corners per side (outer, inner). */
const SWELLING_EYE = { left_cheek: [33, 133], right_cheek: [263, 362] };
/** Nose bridge and tip: the face's centre line. */
const SWELLING_MIDLINE = [6, 4];

/** Relative fullness difference between the cheeks above which one counts as swollen. */
export const SWELLING_MIN_ASYMMETRY = 0.15;

/**
 * How much fuller one cheek is than the other, 0 when even. Positive means the left cheek is
 * fuller. Null when the landmarks are missing.
 */
export function cheekAsymmetry(lm: NormalizedLandmark[], width: number, height: number): number | null {
  const at = (i: number) => {
    const p = lm[i];
    return p ? { x: p.x * width, y: p.y * height, z: p.z * width } : null;
  };
  const dist = (p: { x: number; y: number; z: number }, q: { x: number; y: number; z: number }) =>
    Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
  const mid = SWELLING_MIDLINE.map(at);
  if (mid.some(p => !p)) return null;
  const side = (key: 'left_cheek' | 'right_cheek') => {
    const cheek = SWELLING_CHEEK[key].map(at);
    const [outer, inner] = SWELLING_EYE[key].map(at);
    if (cheek.some(p => !p) || !outer || !inner) return null;
    const eye = dist(outer, inner);
    if (eye === 0) return null;
    // Distance of each cheek point from the nearer centre-line point.
    const reach = cheek.reduce((s, p) => s + Math.min(...mid.map(m => dist(p!, m!))), 0) / cheek.length;
    return reach / eye;
  };
  const l = side('left_cheek');
  const rr = side('right_cheek');
  if (l === null || rr === null) return null;
  return (l - rr) / ((l + rr) / 2);
}

/** Swelling finding: the fuller cheek, when the difference is beyond normal face asymmetry. */
export function swellingOf(asymmetry: number | null): Finding {
  if (asymmetry === null) return { present: false, severity: 'mild', zones: [] };
  const ratio = Math.abs(asymmetry) / SWELLING_MIN_ASYMMETRY;
  if (ratio < 1) return { present: false, severity: 'mild', zones: [] };
  const score = overThreshold(ratio);
  return { present: present(score), severity: severity(score), zones: [asymmetry > 0 ? 'left_cheek' : 'right_cheek'] };
}

// ---- Cheek sides -----------------------------------------------------------------------------
//
// Inside this file 'left_cheek' and 'right_cheek' are the LEFT and RIGHT SIDES OF THE PHOTO (the
// landmark lists are picked that way). Photos are not mirrored, so the photo's left side shows
// the person's own right cheek. The report talks to the person about their own face, so every
// finding's zones are switched to the person's sides on the way out.

/** The person's own cheek for a zone named by photo side; other zones are unchanged. */
export function toPersonSide(zone: string): string {
  if (zone === 'left_cheek') return 'right_cheek';
  if (zone === 'right_cheek') return 'left_cheek';
  return zone;
}

/** A finding with its zones named by the person's own sides. */
export function onPersonSides<T extends { zones: string[] }>(finding: T): T {
  return { ...finding, zones: finding.zones.map(toPersonSide) };
}

/** Severity from a 0-1 score. More conservative thresholds to avoid false positives on normal skin variations. */
function severity(score: number): 'mild' | 'moderate' | 'severe' {
  if (score > 0.7) return 'severe';
  if (score > 0.4) return 'moderate';
  return 'mild';
}

/** Presence from a 0-1 score. */
function present(score: number): boolean {
  return score > 0.25;
}

export async function detectFaceLandmarks(
  image: HTMLImageElement | HTMLVideoElement | OffscreenCanvas,
): Promise<FaceLandmarkerResult> {
  const lm = await getLandmarker();
  return lm.detect(image); // IMAGE mode — static uploaded photos, no timestamps needed
}

/**
 * Run FaceLandmarker on the image and derive skin attributes from landmark
 * geometry plus sampled pixel colours. Heuristic-only — intended as a
 * client-side preview; the authoritative analysis lives in /api/analyze.
 */
export async function analyzeSkinFromLandmarks(
  image: HTMLImageElement | HTMLVideoElement | OffscreenCanvas,
): Promise<{ analysis: SkinAnalysis; landmarks: FaceLandmarkerResult }> {
  const width = image.width;
  const height = image.height;

  // Draw the source frame to an OffscreenCanvas so we can sample pixels.
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D;
  ctx.drawImage(image, 0, 0, width, height);

  const result = await detectFaceLandmarks(image);
  const faces = result.faceLandmarks;

  // No landmarks is not a clean skin result: say so, so no page shows "None detected" for a face
  // that was never read (the upload page treats a thrown error as "no browser analysis").
  if (faces.length === 0) throw new Error('no_face_landmarks');

  const lm = faces[0];

  // All detection is based on three major zones (forehead, left cheek, right cheek)
  // plus under eye. Every attribute is sampled per-zone, then results are combined.
  const MAJOR_ZONES: string[] = ['forehead', 'left_cheek', 'right_cheek'];
  const ALL_ZONES: string[] = [...MAJOR_ZONES, 'under_eyes'];

  const zonePoints: Record<string, NormalizedLandmark[]> = {};
  for (const zone of ALL_ZONES) {
    const indices = ZONE_LANDMARKS[zone];
    zonePoints[zone] = indices.map(i => lm[i]).filter((p): p is NormalizedLandmark => p != null);
  }

  // Detect beard/mustache presence: if 2+ of (chin, nose, lips) zones are dark,
  // neglect those zones for skin colour sampling so facial hair doesn't contaminate.
  const beardPresent = hasBeardOrMustache(ctx, width, height, zonePoints);

  // Sample average colour per zone.
  const zoneColour: Record<string, { r: number; g: number; b: number } | null> = {};
  for (const zone of ALL_ZONES) {
    zoneColour[zone] = zoneAverageColor(ctx, width, height, zonePoints[zone]);
  }

  // ---- Pick the clear zone for skin colour ----
  // A zone is "clear" when it has good landmark coverage and its sampled colour
  // sits in a realistic skin luminance range (not hair/shadow contaminated).
  // The clearest zone wins; its colour is used for skin_color classification.
  let clearZone: string | null = null;
  let clearScore = -1;
  for (const zone of MAJOR_ZONES) {
    // Skip beard zones for bearded males
    if (beardPresent && ['chin', 'lips'].includes(zone)) continue;
    const c = zoneColour[zone];
    if (!c) continue;
    const coverage = zonePoints[zone].length / Math.max(1, ZONE_LANDMARKS[zone].length);
    const lum = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
    const skinLike = lum > 60 && lum < 240 ? 1 : 0;
    const score = coverage * skinLike;
    if (score > clearScore) {
      clearScore = score;
      clearZone = zone;
    }
  }

  // Skin colour from the clear zone (fall back through the other major zones).
  let skin_color = 'medium';
  const clearColor = clearZone ? zoneColour[clearZone] : null;
  if (clearColor) {
    skin_color = classifySkinColor(clearColor.r, clearColor.g, clearColor.b);
  } else {
    for (const zone of MAJOR_ZONES) {
      const c = zoneColour[zone];
      if (c) {
        skin_color = classifySkinColor(c.r, c.g, c.b);
        break;
      }
    }
  }

  // The person's skin tone in Lab: the reference for the spot and redness checks below.
  const tone = measureSkinTone(ctx, width, height, lm);

  // ---- Brightness per zone (for skin type) ----
  const zoneBright: Record<string, number> = {};
  for (const zone of MAJOR_ZONES) {
    const c = zoneColour[zone];
    zoneBright[zone] = c ? (c.r + c.g + c.b) / 3 : 0;
  }

  // Skin type: forehead shine vs cheek dryness (major zones only).
  let skin_type: SkinAnalysis['skin_type'] = 'normal';
  const tZoneBright = zoneBright.forehead;
  const cheekBrightL = zoneBright.left_cheek;
  const cheekBrightR = zoneBright.right_cheek;
  const cheekBright = (cheekBrightL + cheekBrightR) / 2;
  const tZoneShinier = tZoneBright > cheekBright + 15;
  const cheeksDrier = cheekBright < tZoneBright - 15;
  if (tZoneShinier && cheeksDrier) skin_type = 'combination';
  else if (tZoneShinier) skin_type = 'oily';
  else if (cheeksDrier && tZoneBright < 140) skin_type = 'dry';
  else skin_type = 'normal';

  // ---- Redness across all zones (major + under eye) ----
  const rednessZones: string[] = [];
  let rednessScore = 0;
  const checkRed = (zone: string, c: { r: number; g: number; b: number } | null) => {
    if (!c) return;
    const redRatio = c.r / Math.max(1, (c.g + c.b) / 2);
    const score = Math.min(1, Math.max(0, (redRatio - 1.3) / 0.45));
    if (score > 0.4) {
      rednessZones.push(zone);
      rednessScore = Math.max(rednessScore, score);
    }
  };
  for (const zone of ALL_ZONES) {
    checkRed(zone, zoneColour[zone]);
  }
  const redness = { present: present(rednessScore), severity: severity(rednessScore), zones: rednessZones };

  // ---- Acne, pores and dark spots: per-pixel texture on bare skin (see measureTexture) ----
  // A zone is reported for acne or pores, never both.
  const texture = measureTexture(canvas, width, height, lm, tone);
  const { acne, pores } = acneAndPores(texture);
  const { dark_spots } = darkSpotsAndRedness(texture);


  // ---- Swelling: mid-cheek fullness from the 3D face mesh (see cheekAsymmetry) ----
  // Face shape, not brightness, so side lighting and shadow do not read as swelling.
  const swellness = swellingOf(cheekAsymmetry(lm, width, height));

  // ---- Confidence ----
  let confidence: SkinAnalysis['confidence'] = 'low';
  if (faces.length === 1 && clearColor) confidence = 'medium';
  if (faces.length === 1 && clearColor && zonePoints.forehead.length >= 6 && zoneColour.left_cheek && zoneColour.right_cheek) {
    confidence = 'high';
  }

  // Zones are measured by photo side; the report names the person's own cheeks.
  const analysis: SkinAnalysis = {
    skin_type,
    skin_color,
    acne: onPersonSides(acne),
    pores: onPersonSides(pores),
    dark_spots: onPersonSides(dark_spots),
    redness: onPersonSides(redness),
    swellness: onPersonSides(swellness),
    confidence,
  };

  return { analysis, landmarks: result };
}

export async function analyzeSkinFromFile(
  file: File,
): Promise<{ analysis: SkinAnalysis; landmarks: FaceLandmarkerResult }> {
  const image = await fileToImage(file);
  return await analyzeSkinFromLandmarks(image);
}
