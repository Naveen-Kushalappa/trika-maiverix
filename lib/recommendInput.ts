// Validates and cleans the body of POST /api/recommend (FR1.1, FR2.x). Pure module: the
// cleaned analysis holds only the fields that may leave the server (FR4.2), so unknown fields
// are dropped here and can never be forwarded. The cleaned analysis is stable (concerns and
// zones sorted), so equal inputs give equal text for the cache key.

import {
  CONCERN_TYPES,
  PRICE_TIERS,
  SKIN_TYPES,
  type ConcernType,
  type PriceTier,
  type SkinType,
} from './catalogue.ts';
import type { Severity } from './recommend.ts';
import { cleanAllergies } from './userEdits.ts';

/** The body zone codes of SPEC section 8. */
export const ZONE_CODES = [
  'forehead',
  'nose',
  'left_cheek',
  'right_cheek',
  'chin',
  'under_eyes',
  't_zone',
] as const;
export type ZoneCode = (typeof ZONE_CODES)[number];

export type CleanSensitivityFlag = 'redness' | 'irritation' | 'none';

export interface CleanConcern {
  type: ConcernType;
  severity: Severity;
  zones: ZoneCode[];
}

/** The analysis as it is used and sent on: nothing else survives cleaning. */
export interface CleanAnalysis {
  skin_type: SkinType;
  concerns: CleanConcern[];
  sensitivity_flags: CleanSensitivityFlag[];
  summary: string | null;
}

export type InputErrorCode = 'invalid_json' | 'invalid_analysis' | 'invalid_budget_tier';

export type InputResult =
  | { ok: true; analysis: CleanAnalysis; budgetTier: PriceTier | undefined; allergies: string[] }
  | { ok: false; code: InputErrorCode };

const MAX_CONCERNS = 9;
const MAX_ZONES = 7;
const MAX_SUMMARY_CHARS = 500;
const SEVERITIES: readonly Severity[] = ['mild', 'moderate', 'severe'];
const SEVERITY_ORDER: Record<Severity, number> = { severe: 0, moderate: 1, mild: 2 };
const FLAGS: readonly CleanSensitivityFlag[] = ['redness', 'irritation', 'none'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function oneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === 'string' && (list as readonly string[]).includes(value);
}

function byCodeUnit(a: string, b: string): number {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}

function cleanZones(value: unknown): ZoneCode[] {
  if (!Array.isArray(value)) return [];
  const kept = new Set<ZoneCode>();
  for (const zone of value) if (oneOf(ZONE_CODES, zone)) kept.add(zone);
  return [...kept].sort(byCodeUnit).slice(0, MAX_ZONES);
}

function cleanConcerns(value: unknown): CleanConcern[] {
  const out: CleanConcern[] = [];
  // At most 9 concerns are read (FR2.3); unknown types and severities are ignored.
  for (const item of (value as unknown[]).slice(0, MAX_CONCERNS)) {
    if (!isRecord(item)) continue;
    if (!oneOf(CONCERN_TYPES, item.type) || !oneOf(SEVERITIES, item.severity)) continue;
    out.push({ type: item.type, severity: item.severity, zones: cleanZones(item.zones) });
  }
  return out.sort(
    (a, b) =>
      byCodeUnit(a.type, b.type) ||
      SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
      byCodeUnit(a.zones.join(','), b.zones.join(',')),
  );
}

function cleanFlags(value: unknown): CleanSensitivityFlag[] {
  if (!Array.isArray(value)) return [];
  const kept = new Set<CleanSensitivityFlag>();
  for (const flag of value) if (oneOf(FLAGS, flag)) kept.add(flag);
  return [...kept].sort(byCodeUnit);
}

/** Validates and cleans an already parsed body. Never throws. */
export function cleanRecommendBody(body: unknown): InputResult {
  const analysis = isRecord(body) ? body.analysis : undefined;
  if (!isRecord(analysis) || !oneOf(SKIN_TYPES, analysis.skin_type)) {
    return { ok: false, code: 'invalid_analysis' };
  }
  // concerns: optional, but when present it must be an array (FR2.3).
  if (analysis.concerns !== undefined && !Array.isArray(analysis.concerns)) {
    return { ok: false, code: 'invalid_analysis' };
  }

  // budget_tier: absent or "all" means none; anything else must be a known tier (FR2.5).
  const tier = (body as Record<string, unknown>).budget_tier;
  let budgetTier: PriceTier | undefined;
  if (tier !== undefined && tier !== 'all') {
    if (!oneOf(PRICE_TIERS, tier)) return { ok: false, code: 'invalid_budget_tier' };
    budgetTier = tier;
  }

  return {
    ok: true,
    budgetTier,
    // Optional closed list of ingredient ids to avoid; anything else is dropped (FR3.1).
    allergies: cleanAllergies((body as Record<string, unknown>).allergies),
    analysis: {
      skin_type: analysis.skin_type,
      concerns: cleanConcerns(analysis.concerns ?? []),
      sensitivity_flags: cleanFlags(analysis.sensitivity_flags),
      summary:
        typeof analysis.summary === 'string' ? analysis.summary.slice(0, MAX_SUMMARY_CHARS) : null,
    },
  };
}

/** Parses the body text, then validates and cleans it. */
export function parseRecommendBody(text: string): InputResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, code: 'invalid_json' };
  }
  return cleanRecommendBody(parsed);
}
