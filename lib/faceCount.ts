// How many real faces a photo holds, from the detections of the browser-side face detector.
// The raw detector output is not safe to count as it is: it can list the same face twice (boxes
// that overlap) and can report weak or tiny detections in the background. Pure TypeScript with
// no browser or MediaPipe imports, so it runs under node:test.

export interface DetectionLike {
  boundingBox?: { originX: number; originY: number; width: number; height: number };
  categories: ReadonlyArray<{ score: number }>;
}

/** A second face has to be at least this sure to count as a face. */
const MIN_EXTRA_SCORE = 0.7;
/** A second face has to be at least this share of the biggest face's area (about a third of its width). */
const MIN_EXTRA_AREA_SHARE = 0.1;
/** Two boxes that overlap by more than this share of the smaller box are one face. */
const SAME_FACE_OVERLAP = 0.5;

interface Box {
  score: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

function toBoxes(detections: readonly DetectionLike[]): Box[] {
  const out: Box[] = [];
  for (const d of detections) {
    const b = d.boundingBox;
    if (!b || !(b.width > 0) || !(b.height > 0)) continue;
    out.push({ score: d.categories[0]?.score ?? 0, x: b.originX, y: b.originY, w: b.width, h: b.height });
  }
  return out;
}

function overlapShare(a: Box, b: Box): number {
  const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  if (w <= 0 || h <= 0) return 0;
  return (w * h) / Math.min(a.w * a.h, b.w * b.h);
}

/** The number of faces to treat as people in the photo: 0, 1, or more. */
export function countFaces(detections: readonly DetectionLike[]): number {
  const boxes = toBoxes(detections).sort((a, b) => b.score - a.score);

  // One face listed twice: keep the most confident box of every group of overlapping boxes.
  const distinct: Box[] = [];
  for (const box of boxes) {
    if (!distinct.some((kept) => overlapShare(kept, box) > SAME_FACE_OVERLAP)) distinct.push(box);
  }
  if (distinct.length === 0) return 0;

  const biggest = Math.max(...distinct.map((b) => b.w * b.h));
  let count = 0;
  for (const box of distinct) {
    const area = box.w * box.h;
    const isBiggest = area === biggest;
    if (isBiggest || (box.score >= MIN_EXTRA_SCORE && area >= MIN_EXTRA_AREA_SHARE * biggest)) count += 1;
  }
  return count;
}
