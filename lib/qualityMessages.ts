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

/**
 * Shown before the report when a filtered photo could still be analysed (US-3 AC3). A filtered
 * photo that could not be analysed gets the retake message above instead.
 */
export const FILTER_WARNING_MESSAGE =
  'Your photo may not be fully clear, or it may have a filter, so these results may vary. For the best results, use a clear photo without filters.';

/** Shown when the server calls the photo unusable but gives no known reason (A5). */
export const GENERIC_RETAKE_MESSAGE =
  "We couldn't use that photo. Please take a clear, well-lit photo of your face and try again.";

/** The error codes of POST /api/analyze (FR1.4). */
export type AnalyzeErrorCode =
  | 'invalid_photo'
  | 'payload_too_large'
  | 'analysis_unavailable'
  | 'analysis_busy'
  | 'internal_error';

// Friendly, fixed words for each code: the server sends these and the page shows its own copy of
// them, so a provider's text can never reach the person (FR1.4, FR5.2).
export const ANALYZE_ERROR_MESSAGES: Record<AnalyzeErrorCode, string> = {
  invalid_photo: "We couldn't read that photo. Please choose a JPEG or PNG photo and try again.",
  payload_too_large: 'That photo is too large. Please choose a smaller photo and try again.',
  analysis_unavailable: "We couldn't analyse your photo right now. Please try again in a moment.",
  analysis_busy: "We're very busy right now. Please try again in a few minutes.",
  internal_error: 'Something went wrong on our side. Please try again.',
};

/** Shown when no error code applies: the server could not be reached, was too slow or sent nonsense. */
export const ANALYZE_FALLBACK_MESSAGES = {
  network: "We couldn't reach the server. Check your connection and try again.",
  timeout: 'This is taking longer than expected. Please try again.',
  invalid_body: 'We got an answer we could not read. Please try again.',
} as const;

export const FACE_CHECK_MESSAGES: Record<FaceCheckError, string> = {
  no_face: "We couldn't detect a face. Make sure your face is centred and well-lit.",
  multiple_faces: 'More than one face is in the frame. Please take a solo photo.',
};
