// What the upload page does with the answer of POST /api/analyze (A5, FR5.1 to FR5.5): a pure
// decision, so the page itself needs no automated test. It runs in the browser: it imports only
// the contract validator and the message tables, never anything from the server side.

import { isUsable, validateAnalysis, type UsableAnalysis } from './contract.ts';
import {
  ANALYZE_ERROR_MESSAGES,
  ANALYZE_FALLBACK_MESSAGES,
  FILTER_WARNING_MESSAGE,
  GENERIC_RETAKE_MESSAGE,
  QUALITY_MESSAGES,
  type AnalyzeErrorCode,
  type PhotoQualityReason,
} from './qualityMessages.ts';

/** What the page saw: an HTTP answer with its parsed JSON body, or why there was none. */
export type AnalyzeResponseInput =
  | { kind: 'response'; status: number; body: unknown }
  | { kind: 'network' }
  | { kind: 'timeout' }
  | { kind: 'invalid_body' };

export type AnalyzeDecision =
  /**
   * A usable photo: store `df_analysis`, clear the consent, go to the report. With a `warning`
   * (a filtered photo, US-3 AC3) the page shows it first and the person opens the report.
   */
  | { action: 'report'; store: UsableAnalysis; warning: string | null; clearConsent: true }
  /** An unusable photo: show the message and offer "Choose another photo". Nothing is stored. */
  | { action: 'retake'; message: string; clearConsent: true }
  /** A failure: show the message and offer "Try again" with the same photo; keep the consent. */
  | { action: 'error'; message: string; retry: true; clearConsent: false };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function failure(message: string): AnalyzeDecision {
  return { action: 'error', message, retry: true, clearConsent: false };
}

function isQualityReason(value: unknown): value is PhotoQualityReason {
  return typeof value === 'string' && Object.hasOwn(QUALITY_MESSAGES, value);
}

function isErrorCode(value: unknown): value is AnalyzeErrorCode {
  return typeof value === 'string' && Object.hasOwn(ANALYZE_ERROR_MESSAGES, value);
}

/**
 * Whether a failed analysis may be replaced by the browser-side analysis (the last backup).
 * True for a provider or network failure: no answer at all, an unreadable one, a server error
 * or rate limiting. False for the user's own photo problems (400, 413, an unusable photo) and
 * for every 200, so the browser analysis never overrules the model's verdict on a photo.
 */
export function shouldUseBrowserFallback(input: AnalyzeResponseInput): boolean {
  if (input.kind !== 'response') return true; // network, timeout, invalid_body
  return input.status >= 500 || input.status === 429;
}

export function decideAnalyzeOutcome(input: AnalyzeResponseInput): AnalyzeDecision {
  if (input.kind === 'network') return failure(ANALYZE_FALLBACK_MESSAGES.network);
  if (input.kind === 'timeout') return failure(ANALYZE_FALLBACK_MESSAGES.timeout);
  if (input.kind === 'invalid_body') return failure(ANALYZE_FALLBACK_MESSAGES.invalid_body);

  const { status, body } = input;
  if (status === 200) {
    const quality = isRecord(body) && isRecord(body.photo_quality) ? body.photo_quality : null;
    if (quality !== null && quality.usable === false) {
      // The model's own words never reach the page: only the fixed message of the reason.
      const message = isQualityReason(quality.reason) ? QUALITY_MESSAGES[quality.reason] : GENERIC_RETAKE_MESSAGE;
      return { action: 'retake', message, clearConsent: true };
    }
    const checked = validateAnalysis(body);
    if (checked.ok && isUsable(checked.analysis)) {
      const warning = checked.analysis.photo_quality.reason === 'filter_detected' ? FILTER_WARNING_MESSAGE : null;
      return { action: 'report', store: checked.analysis, warning, clearConsent: true };
    }
    return failure(ANALYZE_FALLBACK_MESSAGES.invalid_body);
  }

  // An error status: the code picks the page's own friendly text, never the server's message.
  const error = isRecord(body) && isRecord(body.error) ? body.error : null;
  if (error !== null && isErrorCode(error.code)) return failure(ANALYZE_ERROR_MESSAGES[error.code]);
  return failure(ANALYZE_ERROR_MESSAGES.internal_error);
}
