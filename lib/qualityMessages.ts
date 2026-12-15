// Reason codes from spec section 8 — PM/UX: edit these strings before the demo
export type PhotoQualityReason =
  | 'too_dark'
  | 'blurry'
  | 'face_not_visible'
  | 'multiple_faces'
  | 'filter_detected';

export type FaceCheckError = 'no_face' | 'multiple_faces';

export const QUALITY_MESSAGES: Record<PhotoQualityReason, string> = {
  too_dark: 'Your photo is too dark. Move near a window or a bright light and try again.',
  blurry: 'Your photo is blurry. Hold your phone steady, tap to focus, then retake.',
  face_not_visible: "We couldn't find your face. Centre your face and make sure it's fully visible.",
  multiple_faces: 'More than one face is in the frame. Please take a solo photo.',
  filter_detected: 'Your photo appears to have a filter applied. Please use an unfiltered photo.',
};

export const FACE_CHECK_MESSAGES: Record<FaceCheckError, string> = {
  no_face: "We couldn't detect a face. Make sure your face is centred and well-lit.",
  multiple_faces: 'More than one face is in the frame. Please take a solo photo.',
};
