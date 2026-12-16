// Consent rules for photo analysis. Pure functions over a storage-like object
// so they can be tested with node:test (no browser needed).

export const CONSENT_KEY = 'df_consent';
export const NOTICE_VERSION = 'v2';

export interface ConsentStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface ConsentEntry {
  version: string;
  at: string;
}

export const CONSENT_NOTICE: readonly string[] = [
  'We use your face photo only to analyse your skin.',
  'Your photo is not stored. It is used for this one analysis and then discarded.',
  'Your photo is never shared publicly or with other users.',
  'Your photo is never used to train AI models.',
  'The result is cosmetic guidance, not medical advice.',
  'AI-generated results may not always be 100% accurate.',
  'You will be asked to agree again for each new photo.',
];

export function giveConsent(storage: ConsentStorage, now: Date = new Date()): ConsentEntry {
  const entry: ConsentEntry = { version: NOTICE_VERSION, at: now.toISOString() };
  storage.setItem(CONSENT_KEY, JSON.stringify(entry));
  return entry;
}

export function hasConsent(storage: ConsentStorage): boolean {
  let raw: string | null;
  try {
    raw = storage.getItem(CONSENT_KEY);
  } catch {
    return false;
  }
  if (!raw) return false;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return false;
    const { version, at } = parsed as Record<string, unknown>;
    return version === NOTICE_VERSION && typeof at === 'string' && at.length > 0;
  } catch {
    return false;
  }
}

export function clearConsent(storage: ConsentStorage): void {
  try {
    storage.removeItem(CONSENT_KEY);
  } catch {
    // Storage unavailable: nothing to clear.
  }
}
