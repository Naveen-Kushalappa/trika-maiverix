// Browser-side wrapper around POST /api/recommend (FR8.1, FR8.2). It imports nothing from the
// server modules (lib/llm/, recommendService and friends), so no key or server logic can reach
// the browser bundle (NFR2.2). Plain module: no React or Next imports.

import type { BudgetChoice, RecommendAnalysis, RecommendedProduct } from './recommendations.ts';

export interface RecommendResponse {
  products: RecommendedProduct[];
}

/** A failed recommend call: the HTTP status (0 for a network failure) and, for a 4xx, the code. */
export class RecommendError extends Error {
  status: number;
  code: string | undefined;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'RecommendError';
    this.status = status;
    this.code = code;
  }
}

function errorCodeOf(body: unknown): string | undefined {
  const error = (body as { error?: unknown } | null)?.error;
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : undefined;
}

/**
 * Products for an analysis and a budget choice (default "all", which leaves `budget_tier` out
 * of the request). `fetchImpl` is for tests.
 */
export async function getRecommendations(
  analysis: RecommendAnalysis,
  budgetTier: BudgetChoice = 'all',
  fetchImpl: typeof fetch = (input, init) => fetch(input, init),
  allergies: readonly string[] = [],
): Promise<RecommendResponse> {
  const payload = {
    analysis,
    ...(budgetTier === 'all' ? {} : { budget_tier: budgetTier }),
    ...(allergies.length > 0 ? { allergies } : {}),
  };

  let response: Response;
  try {
    response = await fetchImpl('/api/recommend', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new RecommendError('The recommendation request could not be sent.', 0);
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // Not JSON: handled below by the status.
  }

  if (!response.ok) {
    // Only a client error (4xx) carries its code to the page; a 5xx is just "failed".
    const code = response.status < 500 ? errorCodeOf(body) : undefined;
    throw new RecommendError('The recommendation request failed.', response.status, code);
  }
  const products = (body as { products?: unknown } | null)?.products;
  if (!Array.isArray(products)) {
    throw new RecommendError('The recommendation answer could not be read.', response.status);
  }
  return { products: products as RecommendedProduct[] };
}
