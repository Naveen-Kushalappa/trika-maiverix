// Turns the browser-side face analysis (MediaPipe, df_skin_analysis) into the SPEC section 8
// analysis shape, so that a report and the product recommendations can run without the vision
// model when the display flag NEXT_PUBLIC_REPORT_SOURCE=browser is set. Pure module.
// Skin colour and swellness are not in section 8 and are dropped; the summary is null.

// The zone codes of SPEC section 8 (a copy: recommendInput.ts is a server module).
const ZONE_CODES = ['forehead', 'nose', 'left_cheek', 'right_cheek', 'chin', 'under_eyes', 't_zone'];

type Severity = 'mild' | 'moderate' | 'severe';
interface Finding {
  present: boolean;
  severity: Severity;
  zones: string[];
}

export interface BrowserSkin {
  skin_type: string;
  acne: Finding;
  pores: Finding;
  dark_spots: Finding;
  redness: Finding;
  confidence: string;
}

export interface BuiltAnalysis {
  skin_type: string;
  concerns: { type: string; severity: Severity; zones: string[] }[];
  sensitivity_flags: string[];
  referral_flag: boolean;
  confidence: string;
  summary: null;
}

const CONCERN_FROM: ReadonlyArray<readonly ['acne' | 'pores' | 'dark_spots' | 'redness', string]> = [
  ['acne', 'acne'],
  ['pores', 'enlarged_pores'],
  ['dark_spots', 'dark_spots'],
  ['redness', 'redness'],
];

const SKIN_TYPES = ['oily', 'dry', 'combination', 'normal'];

/** The section 8 analysis for a browser-side result, or null when it cannot be used. */
export function browserToAnalysis(skin: BrowserSkin | null | undefined): BuiltAnalysis | null {
  if (!skin || !SKIN_TYPES.includes(skin.skin_type)) return null;
  const zoneOk = (z: string) => ZONE_CODES.includes(z);
  const concerns: BuiltAnalysis['concerns'] = [];
  for (const [key, type] of CONCERN_FROM) {
    const f = skin[key];
    if (f?.present) {
      concerns.push({ type, severity: f.severity, zones: [...new Set(f.zones.filter(zoneOk))] });
    }
  }
  const flags = skin.redness?.present ? ['redness'] : ['none'];
  const severeAcne = skin.acne?.present && skin.acne.severity === 'severe';
  const confidence = ['low', 'medium', 'high'].includes(skin.confidence) ? skin.confidence : 'low';
  return {
    skin_type: skin.skin_type,
    concerns,
    sensitivity_flags: flags,
    referral_flag: Boolean(severeAcne),
    confidence,
    summary: null,
  };
}

export type AnalysisPath =
  | { path: 'browser'; analysis: BuiltAnalysis }
  | { path: 'ai' };

/**
 * Which analysis the upload page uses. Only with the display flag set to "browser" and a result
 * that can be converted is the vision model skipped; every other case is the AI path, so the
 * model stays the backup when the browser-side analysis failed.
 */
export function chooseAnalysisPath(source: 'ai' | 'browser', skin: BrowserSkin | null | undefined): AnalysisPath {
  if (source === 'browser') {
    const analysis = browserToAnalysis(skin);
    if (analysis) return { path: 'browser', analysis };
  }
  return { path: 'ai' };
}
