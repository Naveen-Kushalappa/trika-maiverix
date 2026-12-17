// Clearing the previous analysis when a new photo is sent. Pure functions over storage-like
// objects so they can be tested with node:test (no browser needed).

import { EDITS_KEY } from './userEdits.ts';

/** Where the photo shown on the report is kept (sessionStorage, as a data URL). */
export const PHOTO_KEY = 'df_skin_image';

/**
 * What one analysis leaves in sessionStorage: results, landmarks, the user's edits and the photo.
 * Consent is not here: the upload flow still needs it and clears it itself once the result is saved.
 */
export const SESSION_ANALYSIS_KEYS: readonly string[] = [
  'df_analysis',
  'df_skin_analysis',
  'df_skin_landmarks',
  EDITS_KEY,
  PHOTO_KEY,
];

export interface RemovableStorage {
  removeItem(key: string): void;
}

/**
 * Removes everything the previous analysis stored in sessionStorage, so the new photo's result
 * replaces it and nothing from the old one is mixed in. Only these keys are removed; anything
 * else the site keeps is left alone. A storage that cannot be reached (private mode, blocked)
 * is skipped.
 */
export function clearAnalysis(session: RemovableStorage | null): void {
  if (!session) return;
  for (const key of SESSION_ANALYSIS_KEYS) {
    try {
      session.removeItem(key);
    } catch {
      // Unreachable storage: nothing to clear there.
    }
  }
}

/** Reads a storage that may throw when the browser blocks it. */
function reach(get: () => Storage): Storage | null {
  try {
    return get();
  } catch {
    return null;
  }
}

/** clearAnalysis on this browser's sessionStorage. */
export function clearBrowserAnalysis(): void {
  clearAnalysis(reach(() => window.sessionStorage));
}
