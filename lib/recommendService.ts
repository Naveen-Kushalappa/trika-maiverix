// The whole flow of POST /api/recommend (B4), without Next.js: validate and clean the body,
// choose the products with B3, look in the cache, check the kill switch and the daily cap, ask
// Gemini then Groq within one deadline, fall back to template sentences, log one summary line.
// Everything it needs comes in through `deps` (providers, clock, timer, logger, catalogue,
// cache, budget), so tests need no key, network or real waiting. Server only.
//
// The AI never chooses, adds or removes products (US-6 AC3): B3 picks them first, and the AI
// only supplies text for products already picked. A provider that fails, is slow, is over the
// cap or is switched off never fails the request: the template sentence covers it.

import { candidates, pickByStep } from './recommend.ts';
import type { Catalogue } from './catalogue.ts';
import { parseRecommendBody, type InputErrorCode } from './recommendInput.ts';
import { buildPrompt, readWhyAnswer, templateSentence, WHY_JSON_SCHEMA } from './recommendWhy.ts';
import type { ReadResult } from './readLimited.ts';
import { createBudget, type Budget } from './llm/budget.ts';
import { createWhyCache, makeCacheKey, type WhyCache } from './llm/cache.ts';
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

/** The route's whole time budget, counted from the moment the handler starts (FR5.2). */
export const DEADLINE_MS = 6500;

/**
 * Time limit of one call, and the least time that must be left to make it. Gemini gets most of
 * the deadline (5.8 s) because it is the provider that carries the load; Groq (about 10 requests
 * a minute) is only the backup and gets what is left.
 */
const PROVIDER_LIMITS: Record<ProviderName, { maxMs: number; minLeftMs: number }> = {
  gemini: { maxMs: 5800, minLeftMs: 1 },
  groq: { maxMs: 1500, minLeftMs: 500 },
};

// ---- log lines (amendment A4): closed unions, so no user data can be added ----

export type LogSource = 'gemini' | 'groq' | 'template' | 'cache' | 'none';
export type AttemptOutcome = 'timeout' | 'error' | 'truncated';
export type SummaryOutcome = 'ok' | AttemptOutcome | 'cache' | 'disabled' | 'capped';

/** One per route call that was not refused. */
export interface SummaryLogLine {
  source: LogSource;
  outcome: SummaryOutcome;
  ms: number;
}

/** One per failed provider attempt. */
export interface AttemptLogLine {
  provider: ProviderName;
  outcome: AttemptOutcome;
  ms: number;
}

export type LogLine = SummaryLogLine | AttemptLogLine;

export interface RecommendDeps {
  /** In the order they are tried: Gemini, then Groq. */
  providers: readonly LlmProvider[];
  catalogue: Catalogue;
  cache: WhyCache;
  budget: Budget;
  maxOutputTokens: number;
  now: () => number;
  /** Calls `fn` after `ms`; returns a function that cancels it. */
  setTimer: (ms: number, fn: () => void) => () => void;
  log: (line: LogLine) => void;
}

export interface RecommendInput {
  /** The request body as read by readLimited. */
  body: ReadResult;
  /** When the handler started (the route reads the clock first thing). */
  startedAt: number;
}

export type ErrorCode = InputErrorCode | 'payload_too_large' | 'internal_error';

export interface RecommendResult {
  status: number;
  body: { products: unknown[] } | { error: { code: ErrorCode; message: string } };
}

// Fixed messages: never a provider error, a key or the user's data (FR1.3).
const ERRORS: Record<ErrorCode, { status: number; message: string }> = {
  invalid_json: { status: 400, message: 'The request body is not valid JSON.' },
  invalid_analysis: { status: 400, message: 'The skin analysis is missing or not valid.' },
  invalid_budget_tier: { status: 400, message: 'The budget tier is not valid.' },
  payload_too_large: { status: 413, message: 'The request body is too large.' },
  internal_error: { status: 500, message: 'Something went wrong. Please try again.' },
};

function errorResult(code: ErrorCode): RecommendResult {
  const { status, message } = ERRORS[code];
  return { status, body: { error: { code, message } } };
}

function attemptOutcome(kind: ProviderErrorKind): AttemptOutcome {
  if (kind === 'timeout') return 'timeout';
  return kind === 'truncated' ? 'truncated' : 'error';
}

/**
 * One provider call with its own abort controller and a timer tied to the injected clock.
 * Whichever ends first wins; the timer aborts the call and counts as a timeout.
 */
async function callProvider(
  provider: LlmProvider,
  limitMs: number,
  request: Omit<ProviderRequest, 'signal'>,
  deps: RecommendDeps,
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

async function recommend(input: RecommendInput & { body: { ok: true; text: string } }, deps: RecommendDeps): Promise<RecommendResult> {
  // 1. Validate and clean. A refused request logs nothing.
  const parsed = parseRecommendBody(input.body.text);
  if (!parsed.ok) return errorResult(parsed.code);
  const { analysis, budgetTier, allergies } = parsed;

  // 2. The products: B3 only, no AI. candidates() runs without a tier so that pickByStep's
  // empty-tier fallback works (FR3.1).
  const chosen = pickByStep(
    candidates(analysis, deps.catalogue, undefined, allergies),
    analysis,
    budgetTier === undefined ? undefined : { budgetTier },
  );

  const finish = (
    accepted: Record<string, string>,
    source: LogSource,
    outcome: SummaryOutcome,
  ): RecommendResult => {
    const products = chosen.map((product) => ({
      ...product,
      why: accepted[product.id] ?? templateSentence(product, analysis),
    }));
    deps.log({ source, outcome, ms: Math.max(0, deps.now() - input.startedAt) });
    return { status: 200, body: { products } };
  };

  // Nothing was chosen, so there is nothing for an AI to write.
  if (chosen.length === 0) return finish({}, 'none', 'ok');

  // 3. The cache comes first: a hit is served even under the kill switch or the cap, and
  // takes nothing from the cap (NFR5.11).
  // The allergies are part of the key (FR3.3) but are never put in the prompt.
  const key = makeCacheKey(
    allergies.length > 0 ? `${JSON.stringify(analysis)}|${allergies.join(',')}` : JSON.stringify(analysis),
    budgetTier ?? '',
  );
  const hit = deps.cache.get(key);
  if (hit && chosen.every((product) => typeof hit[product.id] === 'string')) {
    return finish(hit, 'cache', 'cache');
  }

  // 4. Kill switch, or no provider has a key: the template covers it.
  if (deps.budget.isDisabled() || !deps.providers.some((provider) => provider.enabled)) {
    return finish({}, 'template', 'disabled');
  }

  // 5. Providers in order, each at most once, inside one deadline.
  const prompt = buildPrompt(chosen, analysis);
  const request = {
    system: prompt.system,
    user: prompt.user,
    maxOutputTokens: deps.maxOutputTokens,
    jsonSchema: WHY_JSON_SCHEMA as unknown as Record<string, unknown>,
  };
  const deadline = input.startedAt + DEADLINE_MS;
  let attempts = 0;
  let capped = false;

  for (const provider of deps.providers) {
    if (!provider.enabled) continue;
    const limit = PROVIDER_LIMITS[provider.name];
    const left = deadline - deps.now();
    if (left < limit.minLeftMs) continue;
    if (!deps.budget.tryTake()) {
      capped = true;
      break;
    }
    attempts += 1;

    const { result, ms } = await callProvider(provider, Math.min(limit.maxMs, left), request, deps);
    let failure: ProviderErrorKind;
    if (result.ok) {
      const accepted = readWhyAnswer(result.text, chosen, deps.catalogue);
      if (accepted !== null) {
        // Only a complete answer is cached: every chosen product has an AI sentence (NFR5.12).
        if (chosen.every((product) => accepted[product.id] !== undefined)) deps.cache.set(key, accepted);
        return finish(accepted, provider.name, 'ok');
      }
      failure = 'bad_json'; // unreadable, or no valid sentence at all
    } else {
      failure = result.kind;
    }
    deps.log({ provider: provider.name, outcome: attemptOutcome(failure), ms });
  }

  // 6. Template sentences for everything.
  return finish({}, 'template', capped ? 'capped' : attempts === 0 ? 'timeout' : 'error');
}

/**
 * Handles one POST /api/recommend. `input.body` is the body as read with the size limit;
 * `input.startedAt` is when the handler started, which is when the deadline starts.
 */
export async function handleRecommend(
  input: RecommendInput,
  deps: RecommendDeps,
): Promise<RecommendResult> {
  const body = input.body;
  if (!body.ok) return errorResult(body.error === 'too_large' ? 'payload_too_large' : 'invalid_json');
  try {
    return await recommend({ ...input, body }, deps);
  } catch {
    // The only way here is a bug in the route itself (NFR4.3). Fixed message, no details.
    try {
      deps.log({ source: 'none', outcome: 'error', ms: Math.max(0, deps.now() - input.startedAt) });
    } catch {
      // Logging must not turn a 500 into a crash.
    }
    return errorResult('internal_error');
  }
}

// ---- default wiring, used by the route ----

/** One JSON line per call through console; the line type has no room for user data. */
export function consoleLog(line: LogLine): void {
  console.log(JSON.stringify(line));
}

export function timeoutTimer(ms: number, fn: () => void): () => void {
  const handle = setTimeout(fn, ms);
  return () => clearTimeout(handle);
}

export interface CreateDepsOptions {
  catalogue: Catalogue;
  /** Defaults to the server's own environment, which only lib/llm/config.ts reads. */
  env?: EnvLike;
  fetchImpl?: FetchLike;
  now?: () => number;
  setTimer?: RecommendDeps['setTimer'];
  log?: RecommendDeps['log'];
}

/**
 * Builds the dependencies from the environment. The cache and the budget are created here,
 * so the route keeps one instance of the result for the life of the process.
 */
export function createRecommendDeps(options: CreateDepsOptions): RecommendDeps {
  const config = readLlmConfig(options.env);
  const now = options.now ?? (() => Date.now());
  return {
    providers: [
      createGeminiProvider({ apiKey: config.geminiKey, model: config.geminiModel, fetchImpl: options.fetchImpl }),
      createGroqProvider({ apiKey: config.groqKey, model: config.groqModel, fetchImpl: options.fetchImpl }),
    ],
    catalogue: options.catalogue,
    cache: createWhyCache({ now }),
    budget: createBudget({ cap: config.dailyCallCap, disabled: config.disabled, now }),
    maxOutputTokens: config.maxOutputTokens,
    now,
    setTimer: options.setTimer ?? timeoutTimer,
    log: options.log ?? consoleLog,
  };
}
