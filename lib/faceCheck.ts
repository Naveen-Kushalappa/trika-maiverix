import type { FaceDetector as FaceDetectorType } from '@mediapipe/tasks-vision';
import type {
  FaceLandmarker as FaceLandmarkerType,
  FaceLandmarkerResult,
  NormalizedLandmark,
} from '@mediapipe/tasks-vision';

// ponytail: singleton detectors — one per model, reinstantiate if multi-user SSR ever needed
let detector: FaceDetectorType | null = null;
let landmarker: FaceLandmarkerType | null = null;

async function getDetector(): Promise<FaceDetectorType> {
  if (detector) return detector;
  const { FaceDetector, FilesetResolver } = await import('@mediapipe/tasks-vision');
  const vision = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
  );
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
  const vision = await FilesetResolver.forVisionTasks(
    'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
  );
  landmarker = await FaceLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
    },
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
  if (detections.length === 0) return { ok: false, reason: 'no_face' };
  if (detections.length > 1) return { ok: false, reason: 'multiple_faces' };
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

/** Variance (spread) of RGB across a zone's landmark points — proxy for texture/pores. */
function zoneColorVariance(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  width: number,
  height: number,
  points: NormalizedLandmark[],
): number {
  let sum = 0;
  let sumsq = 0;
  let count = 0;
  for (const p of points) {
    const px = Math.round(p.x * width);
    const py = Math.round(p.y * height);
    if (px < 0 || px >= width || py < 0 || py >= height) continue;
    try {
      const d = ctx.getImageData(px, py, 1, 1).data;
      const lum = 0.299 * d[0] + 0.587 * d[1] + 0.114 * d[2];
      sum += lum;
      sumsq += lum * lum;
      count++;
    } catch {
      // skip
    }
  }
  if (count < 2) return 0;
  const mean = sum / count;
  return sumsq / count - mean * mean;
}

/** Classify sampled skin colour into human skin-tone buckets. */
function classifySkinColor(r: number, g: number, b: number): string {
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
  console.log('Tone', { lum, warmth})
  if (lum > 145 && warmth > 1) return 'fair';   // more generous: fair skin shouldn't fall to dark
  if (lum > 110 || warmth > 0.9) return 'dusky';                  // lowered from 145             // lowered from 115
  return 'dark';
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

  // Defaults when no face is found.
  const empty: SkinAnalysis = {
    skin_type: 'normal',
    skin_color: 'medium',
    acne: { present: false, severity: 'mild', zones: [] },
    pores: { present: false, severity: 'mild', zones: [] },
    dark_spots: { present: false, severity: 'mild', zones: [] },
    redness: { present: false, severity: 'mild', zones: [] },
    swellness: { present: false, severity: 'mild', zones: [] },
    confidence: 'low',
  };

  if (faces.length === 0) return { analysis: empty, landmarks: result };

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

  // ---- Brightness per zone (for skin type / swellness) ----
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

  // ---- Acne across bare zones (forehead + both cheeks) + texture boost ----
  let acneScore = 0;
  const acneZones: string[] = [];
  const checkAcne = (zone: string, c: { r: number; g: number; b: number } | null) => {
    if (!c) return;
    const redRatio = c.r / Math.max(1, (c.g + c.b) / 2);
    const score = Math.min(1, Math.max(0, (redRatio - 1.2) / 0.4));
    if (score > 0.3) {
      acneZones.push(zone);
      acneScore = Math.max(acneScore, score);
    }
  };
  // Acne only on the bare major skin zones — never under the eyes.
  for (const zone of MAJOR_ZONES) {
    checkAcne(zone, zoneColour[zone]);
  }
  // Texture variance boost on the three major zones.
  const majorPoints = MAJOR_ZONES.flatMap(z => zonePoints[z]);
  const majorVar = zoneColorVariance(ctx, width, height, majorPoints);
  if (majorVar > 400) acneScore = Math.min(1, acneScore + 0.2);
  const acne = { present: present(acneScore), severity: severity(acneScore), zones: acneZones };

  // ---- Pores: texture variance across the three major zones ----
  let poresScore = 0;
  const poresZones: string[] = [];
  for (const zone of MAJOR_ZONES) {
    const v = zoneColorVariance(ctx, width, height, zonePoints[zone]);
    if (v > 500) { poresScore = Math.min(1, poresScore + 0.4); poresZones.push(zone); }
  }
  const pores = { present: present(poresScore), severity: severity(poresScore), zones: poresZones };

  // ---- Dark spots: broader sampling patch around each zone landmark ----
  // Samples a 5x5 neighbourhood around each landmark (wider than acne/pores single-pixel
  // sampling) so dark spots between landmarks are caught too. A landmark counts as
  // "has dark spot" when any pixel in its patch is visibly darker than the zone average.
  // Restricted to the bare major zones so dark spots don't bleed into under-eye.
  let darkSpotsScore = 0;
  const darkSpotsZones: string[] = [];
  const darkSpotPatchRadius = 3; // 7x7 patch — ~15% broader radius than acne/pores single pixel
  for (const zone of MAJOR_ZONES) {
    const c = zoneColour[zone];
    const pts = zonePoints[zone];
    if (!c || pts.length === 0) continue;
    const zoneLum = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
    let darkLandmarks = 0;
    for (const p of pts) {
      const cx = Math.round(p.x * width);
      const cy = Math.round(p.y * height);
      let hasDarkPixel = false;
      for (let dy = -darkSpotPatchRadius; dy <= darkSpotPatchRadius && !hasDarkPixel; dy++) {
        for (let dx = -darkSpotPatchRadius; dx <= darkSpotPatchRadius && !hasDarkPixel; dx++) {
          const px = cx + dx;
          const py = cy + dy;
          if (px < 0 || px >= width || py < 0 || py >= height) continue;
          try {
            const d = ctx.getImageData(px, py, 1, 1).data;
            const lum = 0.299 * d[0] + 0.587 * d[1] + 0.114 * d[2];
            if (lum < zoneLum - 35) hasDarkPixel = true;
          } catch {}
        }
      }
      if (hasDarkPixel) darkLandmarks++;
    }
    if (pts.length > 0 && darkLandmarks / pts.length > 0.3) {
      darkSpotsScore = Math.min(1, darkSpotsScore + 0.3);
      darkSpotsZones.push(zone);
    }
  }
  const dark_spots = { present: present(darkSpotsScore), severity: severity(darkSpotsScore), zones: darkSpotsZones };

  // ---- Swellness: left-right cheek brightness asymmetry ----
  let swellnessScore = 0;
  const swellnessZones: string[] = [];
  if (zoneColour.left_cheek && zoneColour.right_cheek) {
    const diff = Math.abs(cheekBrightL - cheekBrightR);
    if (diff > 20) {
      swellnessScore = Math.min(1, diff / 60);
      swellnessZones.push(cheekBrightL < cheekBrightR ? 'left_cheek' : 'right_cheek');
    }
  }
  const swellness = { present: present(swellnessScore), severity: severity(swellnessScore), zones: swellnessZones };

  // ---- Confidence ----
  let confidence: SkinAnalysis['confidence'] = 'low';
  if (faces.length === 1 && clearColor) confidence = 'medium';
  if (faces.length === 1 && clearColor && zonePoints.forehead.length >= 6 && zoneColour.left_cheek && zoneColour.right_cheek) {
    confidence = 'high';
  }

  const analysis: SkinAnalysis = {
    skin_type,
    skin_color,
    acne,
    pores,
    dark_spots,
    redness,
    swellness,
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
