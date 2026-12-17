/**
 * Picks the concerns the report page shows: at most two, most noticeable first.
 *
 * Order: visible concerns (acne, redness) come before everything else, then
 * dark spots and swelling, then pores. Inside the same group the higher
 * severity wins; a tie keeps the group order above.
 */

export type Severity = 'mild' | 'moderate' | 'severe';

export type ReportConcern = { type: string; severity: Severity; zones: string[] };

type Finding = { present: boolean; severity: Severity; zones: string[] };

/** The on-device skin analysis findings this module reads (see lib/faceCheck.ts). */
export type SkinFindings = {
  acne?: Finding;
  redness?: Finding;
  dark_spots?: Finding;
  swellness?: Finding;
  pores?: Finding;
};

export const MAX_REPORT_CONCERNS = 2;

/** Lower number shows first. Acne and redness are the most visible. */
const VISIBILITY_RANK: Record<string, number> = {
  acne: 0,
  redness: 0,
  dark_spots: 1,
  swellness: 1,
  pores: 2,
};

/** Tie-break order inside one visibility group. */
const TYPE_ORDER = ['acne', 'redness', 'dark_spots', 'swellness', 'pores'];

const SEVERITY_RANK: Record<Severity, number> = { severe: 0, moderate: 1, mild: 2 };

function visibilityOf(type: string): number {
  return Object.hasOwn(VISIBILITY_RANK, type) ? VISIBILITY_RANK[type] : 3;
}

function severityOf(s: unknown): number {
  return typeof s === 'string' && Object.hasOwn(SEVERITY_RANK, s) ? SEVERITY_RANK[s as Severity] : 3;
}

function typeOrderOf(type: string): number {
  const i = TYPE_ORDER.indexOf(type);
  return i === -1 ? TYPE_ORDER.length : i;
}

/** Sorts by visibility group, then severity, then type order; returns the first `limit`. */
export function rankConcerns(
  concerns: readonly ReportConcern[],
  limit = MAX_REPORT_CONCERNS,
): ReportConcern[] {
  return [...concerns]
    .sort(
      (a, b) =>
        visibilityOf(a.type) - visibilityOf(b.type) ||
        severityOf(a.severity) - severityOf(b.severity) ||
        typeOrderOf(a.type) - typeOrderOf(b.type),
    )
    .slice(0, limit);
}

/** Turns the on-device findings into concerns, keeping only the ones detected. */
export function concernsFromFindings(findings: SkinFindings): ReportConcern[] {
  const out: ReportConcern[] = [];
  for (const type of TYPE_ORDER) {
    const f = findings[type as keyof SkinFindings];
    if (f?.present) out.push({ type, severity: f.severity, zones: f.zones ?? [] });
  }
  return out;
}

/**
 * The concerns for the report: from the on-device analysis of this photo when
 * there is one, otherwise from the server analysis. Ranked and capped at two.
 */
export function topConcerns(
  findings: SkinFindings | null | undefined,
  fallback: readonly ReportConcern[] | null | undefined,
): ReportConcern[] {
  const source = findings ? concernsFromFindings(findings) : (fallback ?? []);
  return rankConcerns(source);
}

/**
 * Only the concerns at the highest severity present: the severe ones when there are any,
 * otherwise the moderate ones, otherwise the mild ones. Order is kept.
 */
export function highestSeverityOnly<T extends { severity: string }>(concerns: readonly T[]): T[] {
  const top = Math.min(...concerns.map((c) => severityOf(c.severity)));
  return concerns.filter((c) => severityOf(c.severity) === top);
}
