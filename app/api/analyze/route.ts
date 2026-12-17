// POST /api/analyze (SPEC.md §8). A thin wrapper: all the logic is in lib/analyzeService.ts and
// lib/analyzeUpload.ts. Server only; the provider keys are read in lib/llm/config.ts and nowhere else.

import { ANALYZE_DEADLINE_MS, createAnalyzeDeps, handleAnalyze } from '@/lib/analyzeService';
import { readPhoto } from '@/lib/analyzeUpload';

// Vercel time limit in seconds: above the 18 s analysis deadline, so the route can still answer.
export const maxDuration = 30;

// One instance for the life of the process, so the daily analysis cap persists between calls.
const deps = createAnalyzeDeps();

export async function POST(request: Request) {
  const startedAt = Date.now(); // the 18 s deadline counts from here (NFR1.1)
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ANALYZE_DEADLINE_MS);
  try {
    const photo = await readPhoto(request, { signal: controller.signal });
    const result = await handleAnalyze({ photo, startedAt }, deps);
    return Response.json(result.body, { status: result.status });
  } finally {
    clearTimeout(timer);
  }
}
