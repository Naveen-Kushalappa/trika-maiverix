// The plain-language summary of a photo analysis (A4, FR4): the checks that guard the model's
// own summary, and the template summary that replaces it when it fails. Pure module, no I/O.
//
// The model saw the photo, so these checks are the only guard on what the summary says: it must
// be short, have 2 to 4 sentences, make no medical claim, and name no skin type, concern or zone
// that the structured result does not hold (FR4.2).

import {
  isUsable,
  type Analysis,
  type AnalysisConcern,
  type AnalysisSeverity,
  type AnalysisZone,
  type ConcernType,
  type SkinType,
  type UsableAnalysis,
} from './contract.ts';
import { containsClaimWord, countEndings } from './recommendWhy.ts';

export const MAX_SUMMARY_CHARS = 600;
const MIN_ENDINGS = 2;
const MAX_ENDINGS = 4;

export type SummaryProblem = 'empty' | 'length' | 'endings' | 'claim' | 'unlisted_term';

// ---- the vocabulary of words (exhaustive on purpose: the compiler catches a missing key) ----

/** Words and phrases that name each skin type. */
const SKIN_TYPE_TERMS: Record<SkinType, readonly string[]> = {
  oily: ['oily'],
  dry: ['dry'],
  combination: ['combination'],
  normal: ['normal'],
};

/** Words and phrases that name each concern. The first one is the label the template uses. */
const CONCERN_TERMS: Record<ConcernType, readonly string[]> = {
  acne: ['acne', 'breakout', 'breakouts', 'pimple', 'pimples', 'blemish', 'blemishes'],
  dark_spots: ['dark spots', 'dark spot'],
  pigmentation: ['pigmentation', 'hyperpigmentation'],
  enlarged_pores: ['enlarged pores', 'enlarged pore', 'pores', 'pore'],
  dryness: ['dryness', 'dehydration', 'dehydrated', 'flaky', 'flakiness'],
  oiliness: ['oiliness', 'greasy', 'greasiness', 'shine', 'oil'],
  fine_lines: ['fine lines', 'fine line', 'wrinkles', 'wrinkle'],
  redness: ['redness', 'flushing'],
  dark_circles: ['dark circles', 'dark circle'],
};

/** Words and phrases that name each zone. The first one is the label the template uses. */
const ZONE_TERMS: Record<AnalysisZone, readonly string[]> = {
  forehead: ['forehead'],
  nose: ['nose'],
  left_cheek: ['left cheek', 'left cheeks', 'cheek', 'cheeks'],
  right_cheek: ['right cheek', 'right cheeks', 'cheek', 'cheeks'],
  chin: ['chin'],
  under_eyes: ['under eyes', 'under-eye', 'under eye', 'under-eyes'],
  t_zone: ['t-zone', 't zone'],
};

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** A term as a whole word or phrase: not preceded or followed by a letter or digit. */
function mentions(text: string, term: string): boolean {
  return new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(term)}(?![\\p{L}\\p{N}])`, 'iu').test(text);
}

/**
 * True when the text uses a word of this vocabulary that none of the `allowed` entries owns.
 * A word that two entries share (cheeks) counts as allowed when either of them is present.
 */
function namesUnlisted<K extends string>(
  text: string,
  vocabulary: Record<K, readonly string[]>,
  allowed: ReadonlySet<K>,
): boolean {
  const allowedTerms = new Set<string>();
  for (const key of allowed) for (const term of vocabulary[key]) allowedTerms.add(term);
  for (const key of Object.keys(vocabulary) as K[]) {
    for (const term of vocabulary[key]) {
      if (!allowedTerms.has(term) && mentions(text, term)) return true;
    }
  }
  return false;
}

/** What the structured result holds, as sets of vocabulary keys. */
function listed(result: UsableAnalysis) {
  const concerns = new Set<ConcernType>(result.concerns.map((c) => c.type));
  // The sensitivity flag "redness" is a listed finding too, so a summary may say "redness".
  if (result.sensitivity_flags.includes('redness')) concerns.add('redness');
  const zones = new Set<AnalysisZone>(result.concerns.flatMap((c) => c.zones));
  return { skin: new Set<SkinType>([result.skin_type]), concerns, zones };
}

/**
 * Checks the model's summary against the validated result, in this order: empty, length,
 * sentence endings, medical-claim words, and a skin type, concern or zone the result does not
 * hold. Returns the first problem, or null when the summary is acceptable.
 */
export function checkSummary(summary: string, result: UsableAnalysis): SummaryProblem | null {
  const text = summary.trim();
  if (text === '') return 'empty';
  if (text.length > MAX_SUMMARY_CHARS) return 'length';
  const endings = countEndings(text);
  if (endings < MIN_ENDINGS || endings > MAX_ENDINGS) return 'endings';
  if (containsClaimWord(text)) return 'claim';
  const known = listed(result);
  if (
    namesUnlisted(text, SKIN_TYPE_TERMS, known.skin) ||
    namesUnlisted(text, CONCERN_TERMS, known.concerns) ||
    namesUnlisted(text, ZONE_TERMS, known.zones)
  ) {
    return 'unlisted_term';
  }
  return null;
}

// ---- the template summary (built from the structured result, no AI call) ----

const MAX_TEMPLATE_CONCERNS = 3;
const MAX_TEMPLATE_ZONES = 3;
const SEVERITY_RANK: Record<AnalysisSeverity, number> = { severe: 0, moderate: 1, mild: 2 };

/** "a", "a and b", "a, b and c". */
function joinList(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** The zones of one concern in words: up to three, otherwise two and "other areas". */
function zonePhrase(zones: readonly AnalysisZone[]): string {
  if (zones.length === 0) return '';
  const names = zones.map((zone) => ZONE_TERMS[zone][0]);
  const shown = zones.length > MAX_TEMPLATE_ZONES ? [...names.slice(0, 2), 'other areas'] : names;
  return ` on the ${joinList(shown)}`;
}

function concernPhrase(concern: AnalysisConcern): string {
  return `${concern.severity} ${CONCERN_TERMS[concern.type][0]}${zonePhrase(concern.zones)}`;
}

/**
 * The summary used when the model's own fails a check. Two to four sentences, always inside
 * the same checks as the model's summary: skin type; concerns (the most severe three) or none;
 * the sensitivity flags when there are any; the dermatologist note when `referral_flag` is set.
 */
export function templateSummary(result: UsableAnalysis): string {
  const sentences = [`Your skin type looks ${SKIN_TYPE_TERMS[result.skin_type][0]}.`];

  if (result.concerns.length === 0) {
    sentences.push('We did not see any clear skin concerns in this photo.');
  } else {
    // The most severe three (a stable sort: equals keep the model's order), shown in the
    // model's own order.
    const top = new Set(
      [...result.concerns]
        .sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity])
        .slice(0, MAX_TEMPLATE_CONCERNS),
    );
    const shown = result.concerns.filter((concern) => top.has(concern)).map(concernPhrase);
    const more = result.concerns.length > MAX_TEMPLATE_CONCERNS ? ', among others' : '';
    sentences.push(`We noticed ${joinList(shown)}${more}.`);
  }

  const signs: string[] = [];
  if (result.sensitivity_flags.includes('redness')) signs.push('redness');
  if (result.sensitivity_flags.includes('irritation')) signs.push('signs of irritation');
  if (signs.length > 0) {
    sentences.push(`We also saw some ${joinList(signs)}, so your skin may be sensitive.`);
  }

  if (result.referral_flag) {
    sentences.push('Something in your photo looks unusual, so please consider seeing a dermatologist.');
  }
  return sentences.join(' ');
}

/**
 * Settles the summary of a validated answer: null for an unusable photo; for a usable one the
 * model's summary (trimmed) when it passes every check, otherwise the template summary.
 */
export function settleSummary(analysis: Analysis): Analysis {
  if (!isUsable(analysis)) return { ...analysis, summary: null };
  const own = analysis.summary;
  if (own !== null && checkSummary(own, analysis) === null) return { ...analysis, summary: own.trim() };
  return { ...analysis, summary: templateSummary(analysis) };
}
