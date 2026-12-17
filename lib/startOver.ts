// Clearing a finished analysis before the next photo. Pure functions over storage-like objects
// so they can be tested with node:test (no browser needed).

import { CONSENT_KEY } from './consent.ts';
import { EDITS_KEY } from './userEdits.ts';

/** What one analysis leaves in sessionStorage: results, landmarks, the user's edits, consent. */
export const SESSION_ANALYSIS_KEYS: readonly string[] = [
  'df_analysis',
  'df_skin_analysis',
  'df_skin_landmarks',
  EDITS_KEY,
  CONSENT_KEY,
];

/** What one analysis leaves in localStorage: the photo shown on the report. */
export const LOCAL_ANALYSIS_KEYS: readonly string[] = ['df_skin_image'];

export interface RemovableStorage {
  removeItem(key: string): void;
}

/**
 * Removes everything the last analysis stored, so the next photo starts clean. Only these keys
 * are removed; anything else the site keeps is left alone. A storage that cannot be reached
 * (private mode, blocked) is skipped.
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
