// The skin-analysis contract of SPEC.md section 8 (A3, FR3): the vocabularies as `as const`
// lists with their types, the result types, and a hand-written strict validator (no zod: the
// project adds no dependency). The model's answer is untrusted, so anything outside the
// vocabularies or of the wrong type makes the whole answer invalid; unknown extra fields are
// dropped. Pure module, no I/O, shared by the server and the upload page's decision logic.

import { CONCERN_TYPES, SKIN_TYPES, type ConcernType, type SkinType } from './catalogue.ts';
import type { PhotoQualityReason } from './qualityMessages.ts';

export { CONCERN_TYPES, SKIN_TYPES };
export type { ConcernType, SkinType };

export const SEVERITIES = ['mild', 'moderate', 'severe'] as const;
export type AnalysisSeverity = (typeof SEVERITIES)[number];

/** The body zone codes of section 8 (the same list as `ZONE_CODES` in recommendInput.ts). */
export const ZONES = [
  'forehead',
  'nose',
  'left_cheek',
  'right_cheek',
  'chin',
  'under_eyes',
  't_zone',
] as const;
export type AnalysisZone = (typeof ZONES)[number];

export const SENSITIVITY_FLAGS = ['redness', 'irritation', 'none'] as const;
export type SensitivityFlag = (typeof SENSITIVITY_FLAGS)[number];

export const CONFIDENCES = ['low', 'medium', 'high'] as const;
export type Confidence = (typeof CONFIDENCES)[number];

export const PHOTO_QUALITY_REASONS = [
  'too_dark',
  'blurry',
  'face_not_visible',
  'multiple_faces',
  'filter_detected',
] as const satisfies readonly PhotoQualityReason[];

export const MAX_CONCERNS = 9;
export const MAX_ZONES = 7;
/** More flags than the vocabulary has values cannot be valid. */
const MAX_FLAGS = SENSITIVITY_FLAGS.length;

export interface AnalysisConcern {
  type: ConcernType;
  severity: AnalysisSeverity;
  zones: AnalysisZone[];
}

/**
 * A usable photo: the section 8 object plus `summary`, in the field order of section 8. The only
 * reason it can carry is `filter_detected`: analysed, but the upload page warns first.
 */
export interface UsableAnalysis {
  photo_quality: { usable: true; reason: null | 'filter_detected' };
  skin_type: SkinType;
  concerns: AnalysisConcern[];
  sensitivity_flags: SensitivityFlag[];
  referral_flag: boolean;
  confidence: Confidence;
  summary: string | null;
}

/** An unusable photo: always the same fixed shape (FR3.3). */
export interface UnusableAnalysis {
  photo_quality: { usable: false; reason: PhotoQualityReason };
  skin_type: null;
  concerns: [];
  sensitivity_flags: [];
  referral_flag: false;
  confidence: 'low';
  summary: null;
}

export type Analysis = UsableAnalysis | UnusableAnalysis;

export function isUsable(analysis: Analysis): analysis is UsableAnalysis {
  return analysis.photo_quality.usable;
}

export type ValidationResult = { ok: true; analysis: Analysis } | { ok: false };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function oneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value);
}

/** The fixed answer for a photo that cannot be analysed. */
export function qualityFail(reason: PhotoQualityReason): UnusableAnalysis {
  return {
    photo_quality: { usable: false, reason },
    skin_type: null,
    concerns: [],
    sensitivity_flags: [],
    referral_flag: false,
    confidence: 'low',
    summary: null,
  };
}

function readConcerns(value: unknown): AnalysisConcern[] | null {
  if (!Array.isArray(value) || value.length > MAX_CONCERNS) return null;
  const out: AnalysisConcern[] = [];
  for (const item of value) {
    if (!isRecord(item)) return null;
    const { type, severity, zones } = item;
    if (!oneOf(CONCERN_TYPES, type) || !oneOf(SEVERITIES, severity)) return null;
    if (!Array.isArray(zones) || zones.length > MAX_ZONES) return null;
    const kept: AnalysisZone[] = [];
    for (const zone of zones) {
      if (!oneOf(ZONES, zone)) return null;
      kept.push(zone);
    }
    out.push({ type, severity, zones: kept });
  }
  return out;
}

function readFlags(value: unknown): SensitivityFlag[] | null {
  if (!Array.isArray(value) || value.length > MAX_FLAGS) return null;
  const out: SensitivityFlag[] = [];
  for (const flag of value) {
    if (!oneOf(SENSITIVITY_FLAGS, flag)) return null;
    out.push(flag);
  }
  return out;
}

/**
 * Checks an already parsed answer against section 8. Returns the analysis rebuilt from the
 * valid parts only (so unknown fields are gone), or `{ ok: false }`. Never throws.
 *
 * `usable: false` needs one of the five reasons and nothing else: whatever else the model
 * sent is replaced by the fixed quality-fail shape. `usable: true` needs `reason` null, left
 * out or one of the five (only `filter_detected` is kept), a valid skin type, concerns, flags,
 * `referral_flag` and `confidence`. The `summary` is a string or null; a missing one is null
 * (the service then writes its own).
 */
export function validateAnalysis(value: unknown): ValidationResult {
  if (!isRecord(value) || !isRecord(value.photo_quality)) return { ok: false };
  const { usable, reason } = value.photo_quality;

  if (usable === false) {
    return oneOf(PHOTO_QUALITY_REASONS, reason)
      ? { ok: true, analysis: qualityFail(reason) }
      : { ok: false };
  }
  if (usable !== true) return { ok: false };
  // A model that says "usable" but also names a valid quality reason (seen with Gemini on a
  // polished stock photo) gave a full analysis: usable wins. `filter_detected` is kept for the
  // warning on the upload page; the other four contradict "usable" and are dropped. An unknown
  // reason is still invalid.
  if (reason !== null && reason !== undefined && !oneOf(PHOTO_QUALITY_REASONS, reason)) {
    return { ok: false };
  }

  const concerns = readConcerns(value.concerns);
  const flags = readFlags(value.sensitivity_flags);
  const { skin_type: skinType, referral_flag: referral, confidence, summary } = value;
  if (concerns === null || flags === null) return { ok: false };
  if (!oneOf(SKIN_TYPES, skinType) || typeof referral !== 'boolean' || !oneOf(CONFIDENCES, confidence)) {
    return { ok: false };
  }
  if (summary !== undefined && summary !== null && typeof summary !== 'string') return { ok: false };

  return {
    ok: true,
    analysis: {
      photo_quality: { usable: true, reason: reason === 'filter_detected' ? reason : null },
      skin_type: skinType,
      concerns,
      sensitivity_flags: flags,
      referral_flag: referral,
      confidence,
      summary: typeof summary === 'string' ? summary : null,
    },
  };
}

/** Parses the model's answer text, then validates it. Never throws. */
export function parseAnalysis(text: string): ValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false };
  }
  return validateAnalysis(parsed);
}
