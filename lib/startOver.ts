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

/** Older versions kept the photo in localStorage, where it outlived the visit: remove it too. */
export const LOCAL_ANALYSIS_KEYS: readonly string[] = [PHOTO_KEY];

export interface RemovableStorage {
  removeItem(key: string): void;
}

/**
 * Removes everything the previous analysis stored, so the new photo's result replaces it and
 * nothing from the old one is mixed in. Only these keys are removed; anything else the site
 * keeps is left alone. A storage that cannot be reached (private mode, blocked) is skipped.
 */
export function clearAnalysis(session: RemovableStorage | null, local: RemovableStorage | null): void {
  const remove = (storage: RemovableStorage | null, keys: readonly string[]) => {
    if (!storage) return;
    for (const key of keys) {
      try {
        storage.removeItem(key);
      } catch {
        // Unreachable storage: nothing to clear there.
      }
    }
  };
  remove(session, SESSION_ANALYSIS_KEYS);
  remove(local, LOCAL_ANALYSIS_KEYS);
}

/** Reads a storage that may throw when the browser blocks it. */
function reach(get: () => Storage): Storage | null {
  try {
    return get();
  } catch {
    return null;
  }
}

/** clearAnalysis on this browser's sessionStorage and localStorage. */
export function clearBrowserAnalysis(): void {
  clearAnalysis(reach(() => window.sessionStorage), reach(() => window.localStorage));
}
