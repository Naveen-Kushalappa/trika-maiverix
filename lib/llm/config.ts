// The one place that reads the environment for the provider layer (NFR2.1). Keys and
// limits come only from the env object passed in; the default is the server's process.env.

export interface LlmConfig {
  /** null when the key is missing or empty: that provider is switched off. */
  geminiKey: string | null;
  groqKey: string | null;
  geminiModel: string;
  groqModel: string;
  maxOutputTokens: number;
  dailyCallCap: number;
  /** Daily provider-call cap of the photo analysis (A3), separate from `dailyCallCap`. */
  analyzeDailyCap: number;
  /** The kill switch: LLM_DISABLED set to exactly "1". */
  disabled: boolean;
}

export type EnvLike = Readonly<Record<string, string | undefined>>;

const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';
const DEFAULT_GROQ_MODEL = 'qwen/qwen3.8-27b';
const DEFAULT_MAX_OUTPUT_TOKENS = 600;
// Demo-sized: about 50 people at once must not hit the cap (counters are per server instance).
const DEFAULT_DAILY_CALL_CAP = 1000;
const DEFAULT_ANALYZE_DAILY_CAP = 400;

function text(value: string | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** A whole number written in digits, or null. */
function wholeNumber(value: string | undefined): number | null {
  return value !== undefined && /^\d{1,9}$/.test(value) ? Number(value) : null;
}

export function readLlmConfig(env: EnvLike = process.env): LlmConfig {
  const tokens = wholeNumber(env.LLM_MAX_OUTPUT_TOKENS);
  const cap = wholeNumber(env.LLM_DAILY_CALL_CAP);
  const analyzeCap = wholeNumber(env.LLM_ANALYZE_DAILY_CAP);
  return {
    geminiKey: text(env.GEMINI_API_KEY),
    groqKey: text(env.GROQ_API_KEY),
    geminiModel: text(env.GEMINI_MODEL) ?? DEFAULT_GEMINI_MODEL,
    groqModel: text(env.GROQ_MODEL) ?? DEFAULT_GROQ_MODEL,
    // Accepted range 200 to 1200 (scalability design); anything else is the default.
    maxOutputTokens:
      tokens !== null && tokens >= 200 && tokens <= 1200 ? tokens : DEFAULT_MAX_OUTPUT_TOKENS,
    dailyCallCap: cap !== null && cap >= 1 ? cap : DEFAULT_DAILY_CALL_CAP,
    analyzeDailyCap:
      analyzeCap !== null && analyzeCap >= 1 ? analyzeCap : DEFAULT_ANALYZE_DAILY_CAP,
    disabled: env.LLM_DISABLED === '1',
  };
}
