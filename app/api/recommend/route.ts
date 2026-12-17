// POST /api/recommend (SPEC.md §11). A thin wrapper: all the logic is in lib/recommendService.ts.
// Server only; the provider keys are read in lib/llm/config.ts and nowhere else.

import catalogueData from '@/data/catalogue.json';
import type { Catalogue } from '@/lib/catalogue';
import { readLimited } from '@/lib/readLimited';
import { DEADLINE_MS, createRecommendDeps, handleRecommend } from '@/lib/recommendService';

// Vercel time limit in seconds: above the 6.5 s deadline, so the route can still answer.
export const maxDuration = 10;

// One instance for the life of the process, so the cache and the daily cap persist between calls.
const deps = createRecommendDeps({ catalogue: catalogueData as Catalogue });

export async function POST(request: Request) {
  const startedAt = Date.now(); // the 6.5 s deadline counts from here (FR5.2)
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEADLINE_MS);
  try {
    const body = await readLimited(request.body, { signal: controller.signal });
    const result = await handleRecommend({ body, startedAt }, deps);
    return Response.json(result.body, { status: result.status });
  } finally {
    clearTimeout(timer);
  }
}
