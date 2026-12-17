// The whole flow of POST /api/analyze (A3 to A5), without Next.js: check the upload, the kill
// switch and the daily cap, ask Gemini then Groq with the photo inside one deadline, validate the
// answer strictly, settle the summary, log one summary line. Everything it needs comes in through
// `deps` (providers, budget, clock, timer, logger), so tests need no key, network or real
// waiting. Server only.
//
// The route never invents an analysis (NFR4.1): when no provider gives a valid answer within the
// attempts (two, or three when Gemini and Groq both failed and time is left) it answers with a
// friendly error. The photo is held in memory for this call only and
// never reaches a log line, an error message or a cache (NFR2.1).

import { buildAnalyzePrompt, ANALYSIS_JSON_SCHEMA } from './analyzePrompt.ts';
import { settleSummary } from './analyzeSummary.ts';
import type { PhotoResult } from './analyzeUpload.ts';
import { parseAnalysis, type Analysis } from './contract.ts';
import { createBudget, type Budget } from './llm/budget.ts';
import { readLlmConfig, type EnvLike } from './llm/config.ts';
import { createGeminiProvider } from './llm/gemini.ts';
import { createGroqProvider } from './llm/groq.ts';
import type {
  FetchLike,
  LlmProvider,
  ProviderErrorKind,
  ProviderName,
  ProviderRequest,
  ProviderResult,
} from './llm/types.ts';
import { ANALYZE_ERROR_MESSAGES, type AnalyzeErrorCode } from './qualityMessages.ts';

/** The route's whole time budget, counted from the moment the handler starts (NFR1.1). */
export const ANALYZE_DEADLINE_MS = 18000;

/** The answer is the section 8 JSON plus a summary: more room than the B4 sentences need. */
export const ANALYZE_MAX_OUTPUT_TOKENS = 1500;

/** Time limit of one call, and the least time that must be left to make it (NFR1.2). */
const PROVIDER_LIMITS: Record<ProviderName, { maxMs: number; minLeftMs: number }> = {
  gemini: { maxMs: 12000, minLeftMs: 1 },
  groq: { maxMs: 6000, minLeftMs: 3000 },
};

/** Each usable provider is tried once; with only one usable provider it is tried twice (FR2.2). */
const MAX_ATTEMPTS = 2;

/**
 * After Gemini and then Groq both failed, one more Gemini call is made when at least this much of
 * the deadline is left (FR2.6). At most three provider calls for one photo.
 */
const RETRY_MIN_LEFT_MS = 6000;

// ---- log lines (NFR5.1): closed unions, so no user data can be added ----

export type AnalyzeLogSource = 'gemini' | 'groq' | 'none';
export type AnalyzeAttemptOutcome = 'timeout' | 'error' | 'invalid';
export type AnalyzeSummaryOutcome =
  | 'ok'
  | 'unusable_photo'
  | 'invalid'
  | 'timeout'
  | 'error'
  | 'disabled'
  | 'capped'
  | 'refused';

/** One per request. */
export interface AnalyzeSummaryLogLine {
  source: AnalyzeLogSource;
  outcome: AnalyzeSummaryOutcome;
  attempts: number;
  ms: number;
}

/** One per failed provider attempt. */
export interface AnalyzeAttemptLogLine {
  provider: ProviderName;
  outcome: AnalyzeAttemptOutcome;
  ms: number;
}

export type AnalyzeLogLine = AnalyzeSummaryLogLine | AnalyzeAttemptLogLine;

export interface AnalyzeDeps {
  /** In the order they are tried: Gemini, then Groq. */
  providers: readonly LlmProvider[];
  /** Its own daily cap, separate from the recommendation sentences' budget. */
  budget: Budget;
  maxOutputTokens: number;
  now: () => number;
  /** Calls `fn` after `ms`; returns a function that cancels it. */
  setTimer: (ms: number, fn: () => void) => () => void;
  log: (line: AnalyzeLogLine) => void;
}

export interface AnalyzeInput {
  /** The upload as read by readPhoto. */
  photo: PhotoResult;
  /** When the handler started (the route reads the clock first thing). */
  startedAt: number;
}

export interface AnalyzeResult {
  status: number;
  body: Analysis | { error: { code: AnalyzeErrorCode; message: string } };
}

const ERROR_STATUS: Record<AnalyzeErrorCode, number> = {
  invalid_photo: 400,
  payload_too_large: 413,
  analysis_unavailable: 503,
  analysis_busy: 503,
  internal_error: 500,
};

// Fixed messages: never a provider error, a key or the photo (FR1.4).
function errorResult(code: AnalyzeErrorCode): AnalyzeResult {
  return { status: ERROR_STATUS[code], body: { error: { code, message: ANALYZE_ERROR_MESSAGES[code] } } };
}

function attemptOutcome(kind: ProviderErrorKind | 'invalid'): AnalyzeAttemptOutcome {
  if (kind === 'timeout') return 'timeout';
  return kind === 'bad_json' || kind === 'truncated' || kind === 'invalid' ? 'invalid' : 'error';
}

/**
 * One provider call with its own abort controller and a timer tied to the injected clock.
 * Whichever ends first wins; the timer aborts the call and counts as a timeout.
 */
async function callProvider(
  provider: LlmProvider,
  limitMs: number,
  request: Omit<ProviderRequest, 'signal'>,
  deps: Pick<AnalyzeDeps, 'now' | 'setTimer'>,
): Promise<{ result: ProviderResult; ms: number }> {
  const controller = new AbortController();
  const start = deps.now();
  let cancelTimer: () => void = () => {};
  const timedOut = new Promise<ProviderResult>((resolve) => {
    cancelTimer = deps.setTimer(limitMs, () => {
      controller.abort();
      resolve({ ok: false, kind: 'timeout' });
    });
  });
  const call = (async (): Promise<ProviderResult> => {
    try {
      return await provider.generateJson({ ...request, signal: controller.signal });
    } catch {
      return { ok: false, kind: 'http_error' }; // adapters never throw; this is a safety net
    }
  })();
  const result = await Promise.race([call, timedOut]);
  cancelTimer();
  return { result, ms: Math.max(0, deps.now() - start) };
}

/**
 * The providers to try, in order: each usable provider once. With only one usable provider (the
 * other has no key) that provider is tried twice, so the answer is retried once (FR2.2). At most
 * two attempts either way; the extra Gemini call of FR2.6 is added later, only with two providers.
 */
function attemptPlan(providers: readonly LlmProvider[]): LlmProvider[] {
  const usable = providers.filter((provider) => provider.enabled);
  if (usable.length === 0) return [];
  return usable.length === 1 ? [usable[0], usable[0]] : usable.slice(0, MAX_ATTEMPTS);
}

async function analyze(
  input: AnalyzeInput & { photo: { ok: true; mimeType: 'image/jpeg' | 'image/png'; bytes: Uint8Array } },
  deps: AnalyzeDeps,
): Promise<AnalyzeResult> {
  const elapsed = () => Math.max(0, deps.now() - input.startedAt);
  const summaryLine = (source: AnalyzeLogSource, outcome: AnalyzeSummaryOutcome, attempts: number) =>
    deps.log({ source, outcome, attempts, ms: elapsed() });

  // 1. Kill switch, or no provider has a key: nothing can be asked.
  const plan = attemptPlan(deps.providers);
  if (deps.budget.isDisabled() || plan.length === 0) {
    summaryLine('none', 'disabled', 0);
    return errorResult('analysis_unavailable');
  }

  // 2. The prompt and the photo: the only things a provider receives (NFR2.6).
  const prompt = buildAnalyzePrompt();
  const request: Omit<ProviderRequest, 'signal'> = {
    system: prompt.system,
    user: prompt.user,
    maxOutputTokens: deps.maxOutputTokens,
    jsonSchema: ANALYSIS_JSON_SCHEMA,
    image: { mimeType: input.photo.mimeType, base64: Buffer.from(input.photo.bytes).toString('base64') },
    temperature: 0,
  };

  // 3. The attempts, inside one deadline counted from the handler start.
  const deadline = input.startedAt + ANALYZE_DEADLINE_MS;
  let attempts = 0;
  let capped = false;
  let lastFailure: AnalyzeAttemptOutcome = 'timeout'; // nothing could start: the time was gone
  let geminiFailed = false;
  let groqFailed = false;

  // The extra Gemini call (FR2.6) joins the plan only once Gemini and Groq have both failed and
  // enough time is left; it goes through the same budget and deadline as every other call.
  const queue = [...plan];
  let retryQueued = false;
  for (let index = 0; index < queue.length; index += 1) {
    const provider = queue[index];
    const limit = PROVIDER_LIMITS[provider.name];
    const left = deadline - deps.now();
    if (left < limit.minLeftMs) continue;
    if (!deps.budget.tryTake()) {
      capped = true;
      break;
    }
    attempts += 1;

    const { result, ms } = await callProvider(provider, Math.min(limit.maxMs, left), request, deps);
    let failure: ProviderErrorKind | 'invalid';
    if (result.ok) {
      const parsed = parseAnalysis(result.text);
      if (parsed.ok) {
        const settled = settleSummary(parsed.analysis);
        summaryLine(provider.name, settled.photo_quality.usable ? 'ok' : 'unusable_photo', attempts);
        return { status: 200, body: settled };
      }
      failure = 'invalid';
    } else {
      failure = result.kind;
    }
    lastFailure = attemptOutcome(failure);
    deps.log({ provider: provider.name, outcome: lastFailure, ms });

    if (provider.name === 'gemini') geminiFailed = true;
    else groqFailed = true;
    if (
      !retryQueued &&
      geminiFailed &&
      groqFailed &&
      index === queue.length - 1 &&
      deadline - deps.now() >= RETRY_MIN_LEFT_MS
    ) {
      const gemini = plan.find((candidate) => candidate.name === 'gemini');
      if (gemini) {
        queue.push(gemini);
        retryQueued = true;
      }
    }
  }

  // 4. No valid answer: a friendly error, never an invented analysis (NFR4.1).
  if (capped) {
    summaryLine('none', 'capped', attempts);
    return errorResult('analysis_busy');
  }
  summaryLine('none', lastFailure, attempts);
  return errorResult('analysis_unavailable');
}

/**
 * Handles one POST /api/analyze. `input.photo` is the upload as read by readPhoto; `startedAt`
 * is when the handler started, which is when the deadline starts.
 */
export async function handleAnalyze(input: AnalyzeInput, deps: AnalyzeDeps): Promise<AnalyzeResult> {
  const photo = input.photo;
  try {
    if (!photo.ok) {
      deps.log({ source: 'none', outcome: 'refused', attempts: 0, ms: Math.max(0, deps.now() - input.startedAt) });
      return errorResult(photo.error);
    }
    return await analyze({ ...input, photo }, deps);
  } catch {
    // The only way here is a bug in the route itself (NFR4.2). Fixed message, no details.
    try {
      deps.log({ source: 'none', outcome: 'error', attempts: 0, ms: Math.max(0, deps.now() - input.startedAt) });
    } catch {
      // Logging must not turn a 500 into a crash.
    }
    return errorResult('internal_error');
  }
}

// ---- default wiring, used by the route ----

/** One JSON line per call through console; the line type has no room for user data. */
export function consoleLog(line: AnalyzeLogLine): void {
  console.log(JSON.stringify(line));
}

export function timeoutTimer(ms: number, fn: () => void): () => void {
  const handle = setTimeout(fn, ms);
  return () => clearTimeout(handle);
}

export interface CreateAnalyzeDepsOptions {
  /** Defaults to the server's own environment, which only lib/llm/config.ts reads. */
  env?: EnvLike;
  fetchImpl?: FetchLike;
  now?: () => number;
  setTimer?: AnalyzeDeps['setTimer'];
  log?: AnalyzeDeps['log'];
}

/**
 * Builds the dependencies from the environment. The budget (its own cap, counted per provider
 * call) is created here, so the route keeps one instance of the result for the life of the process.
 */
export function createAnalyzeDeps(options: CreateAnalyzeDepsOptions = {}): AnalyzeDeps {
  const config = readLlmConfig(options.env);
  const now = options.now ?? (() => Date.now());
  return {
    providers: [
      createGeminiProvider({ apiKey: config.geminiKey, model: config.geminiModel, fetchImpl: options.fetchImpl }),
      createGroqProvider({ apiKey: config.groqKey, model: config.groqModel, fetchImpl: options.fetchImpl }),
    ],
    budget: createBudget({ cap: config.analyzeDailyCap, disabled: config.disabled, now }),
    maxOutputTokens: ANALYZE_MAX_OUTPUT_TOKENS,
    now,
    setTimer: options.setTimer ?? timeoutTimer,
    log: options.log ?? consoleLog,
  };
}
