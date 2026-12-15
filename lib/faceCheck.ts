import type { FaceDetector as FaceDetectorType } from '@mediapipe/tasks-vision';

// ponytail: singleton detector — reinstantiate if multi-user SSR ever needed
let detector: FaceDetectorType | null = null;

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
