import { highestSeverityOnly } from './topConcerns.ts';

// Rows of the report's "Skin analysis" section (US-5 AC1). The AI result comes first. The
// browser-side face analysis fills only what the AI result cannot say (skin colour and
// swellness are not in the SPEC section 8 contract), and is the whole source when there is no
// AI result. A concern the AI can report but did not find reads "None detected"; it is never
// overruled by the browser-side analysis, so the two cannot disagree on screen.

export type RowSeverity = 'mild' | 'moderate' | 'severe';

export interface AiConcernLike {
  type: string;
  severity: RowSeverity;
  zones: string[];
}

export interface BrowserFinding {
  present: boolean;
  severity: RowSeverity;
  zones: string[];
}

export interface BrowserSkinAnalysisLike {
  skin_color: string;
  acne: BrowserFinding;
  pores: BrowserFinding;
  dark_spots: BrowserFinding;
  redness: BrowserFinding;
  swellness: BrowserFinding;
}

export const ROW_KEYS = ['acne', 'pores', 'dark_spots', 'redness', 'swellness'] as const;
export type RowKey = (typeof ROW_KEYS)[number];

export const ROW_LABELS: Record<RowKey, string> = {
  acne: 'Acne',
  pores: 'Pores',
  dark_spots: 'Dark spots',
  redness: 'Redness',
  swellness: 'Swellness',
};

/** The AI concern types that fill each row; swellness has none (the AI cannot report it). */
const AI_TYPES: Record<RowKey, readonly string[]> = {
  acne: ['acne'],
  pores: ['enlarged_pores'],
  dark_spots: ['dark_spots', 'pigmentation'],
  redness: ['redness'],
  swellness: [],
};

export type RowState =
  | { kind: 'found'; severity: RowSeverity; zones: string[]; source: 'ai' | 'browser' }
  | { kind: 'none' }
  | { kind: 'unknown' };

export interface SkinRow {
  key: RowKey;
  label: string;
  state: RowState;
}

export interface SkinRows {
  skinColor: string | null;
  rows: SkinRow[];
}

const SEVERITY_RANK: Record<RowSeverity, number> = { mild: 1, moderate: 2, severe: 3 };

function fromAi(key: RowKey, concerns: readonly AiConcernLike[]): RowState {
  const matches = concerns.filter((c) => AI_TYPES[key].includes(c.type));
  if (matches.length === 0) return { kind: 'none' };
  const worst = matches.reduce((a, b) => (SEVERITY_RANK[b.severity] > SEVERITY_RANK[a.severity] ? b : a));
  const zones = [...new Set(matches.flatMap((c) => c.zones))];
  return { kind: 'found', severity: worst.severity, zones, source: 'ai' };
}

function fromBrowser(finding: BrowserFinding | undefined): RowState {
  if (!finding) return { kind: 'unknown' };
  return finding.present
    ? { kind: 'found', severity: finding.severity, zones: [...finding.zones], source: 'browser' }
    : { kind: 'none' };
}

/** Which result comes first on the report (a public, non-secret display flag). */
export type ReportSource = 'ai' | 'browser';

/** Reads the `NEXT_PUBLIC_REPORT_SOURCE` flag: only the exact value `browser` switches it. */
export function readReportSource(value: string | undefined): ReportSource {
  return value?.trim().toLowerCase() === 'browser' ? 'browser' : 'ai';
}

/**
 * Builds the rows. `ai` is the AI concern list or null when there is no AI result; `browser` is
 * the browser-side analysis or null when it did not run.
 *
 * `source` 'ai' (the default): the AI result first, and the browser analysis only for what the AI
 * cannot say. `source` 'browser': the browser analysis first (every row it can fill), and the AI
 * result only for a row the browser analysis did not run for.
 */
export function buildSkinRows(
  ai: readonly AiConcernLike[] | null,
  browser: BrowserSkinAnalysisLike | null,
  source: ReportSource = 'ai',
): SkinRows {
  const rows = ROW_KEYS.map((key): SkinRow => {
    let state: RowState;
    if (source === 'browser' && browser) state = fromBrowser(browser[key]);
    else if (ai !== null && AI_TYPES[key].length > 0) state = fromAi(key, ai);
    else state = fromBrowser(browser?.[key]);
    return { key, label: ROW_LABELS[key], state };
  });
  return { skinColor: browser ? browser.skin_color : null, rows };
}

export interface ReportConcernLike {
  type: string;
  severity: RowSeverity;
  zones: string[];
}

/**
 * The report's "Concerns" list: every finding the Skin analysis rows show (as the row reads it,
 * so the two always agree) plus the other concerns that have no row (`others`, e.g. dark
 * circles), keeping only the most serious level present: the severe ones when there are any,
 * otherwise the moderate ones, otherwise the mild ones.
 */
export function reportConcerns(rows: readonly SkinRow[], others: readonly ReportConcernLike[]): ReportConcernLike[] {
  const all: ReportConcernLike[] = [];
  for (const row of rows) {
    if (row.state.kind === 'found') all.push({ type: row.key, severity: row.state.severity, zones: row.state.zones });
  }
  all.push(...others);
  return highestSeverityOnly(all);
}
