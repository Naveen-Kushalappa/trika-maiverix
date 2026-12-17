// Types of the provider layer (B4): the provider interface, its result and the fixed error
// kinds. Server only; no React or Next.js imports. Text, plus one optional image for the
// photo analysis (A3).

/** The six fixed failure kinds. Adapters return only these, never raw error text. */
export const PROVIDER_ERROR_KINDS = [
  'no_key',
  'timeout',
  'http_error',
  'bad_json',
  'truncated',
  'refused',
] as const;
export type ProviderErrorKind = (typeof PROVIDER_ERROR_KINDS)[number];

export type ProviderName = 'gemini' | 'groq';

export interface ProviderRequest {
  system: string;
  user: string;
  /** Hard cap on the answer size, in tokens (NFR5.2). */
  maxOutputTokens: number;
  /** Aborted by the caller at the call's time limit. */
  signal: AbortSignal;
  /** JSON schema of the answer, for providers that can enforce one. */
  jsonSchema?: Record<string, unknown>;
  /** One inline picture sent with the prompt (A3). Absent for the text-only B4 calls. */
  image?: ProviderImage;
  /** Sampling temperature. Absent: the adapter's own default (0.2), exactly as in B4. */
  temperature?: number;
}

export interface ProviderImage {
  mimeType: 'image/jpeg' | 'image/png';
  /** The picture's bytes as base64, without a `data:` prefix. */
  base64: string;
}

export type ProviderResult = { ok: true; text: string } | { ok: false; kind: ProviderErrorKind };

export interface LlmProvider {
  name: ProviderName;
  /** False when the provider has no key; the caller skips it without a call. */
  enabled: boolean;
  /** Never throws: every failure comes back as one of the fixed kinds. */
  generateJson(request: ProviderRequest): Promise<ProviderResult>;
}

/** The part of `fetch` the adapters use, so tests can pass a fake. */
export type FetchLike = (url: string, init: RequestInit) => Promise<Response>;
