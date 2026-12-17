// Shared fakes for the B4 tests: a fake fetch, a fake clock with an automatic timer, and
// fake providers. Nothing here touches the network, a key or real time.

import type { FetchLike, LlmProvider, ProviderErrorKind, ProviderName, ProviderRequest, ProviderResult } from '../lib/llm/types.ts';

export interface FetchCall {
  url: string;
  init: RequestInit;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

/** A fake fetch that records every call and answers with what `answer` returns. */
export function fakeFetch(answer: (call: FetchCall) => Response | Promise<Response>): {
  fetch: FetchLike;
  calls: FetchCall[];
} {
  const calls: FetchCall[] = [];
  const fetch: FetchLike = async (url, init) => {
    const headers = { ...(init.headers as Record<string, string>) };
    const call: FetchCall = {
      url: String(url),
      init,
      headers,
      body: JSON.parse(String(init.body)) as Record<string, unknown>,
    };
    calls.push(call);
    return answer(call);
  };
  return { fetch, calls };
}

/**
 * A fake clock plus a timer that fires by itself: a timer fires on the next macro-task
 * (moving the clock forward by its delay) unless it was cancelled first. A provider that
 * answers at once cancels it; a provider that hangs is cut off by it. Nothing really waits.
 */
export function fakeClock(start = Date.UTC(2026, 11, 16, 10, 0, 0)): {
  now: () => number;
  advance: (ms: number) => void;
  setTimer: (ms: number, fn: () => void) => () => void;
  timers: number[];
} {
  let t = start;
  const timers: number[] = [];
  return {
    now: () => t,
    advance: (ms) => {
      t += ms;
    },
    timers,
    setTimer: (ms, fn) => {
      timers.push(ms);
      const handle = setImmediate(() => {
        t += ms;
        fn();
      });
      return () => clearImmediate(handle);
    },
  };
}

export type FakeBehaviour =
  | { answer: Record<string, string> }
  /** Answers with one sentence per product id found in the prompt's "Products:" line. */
  | { writer: (id: string) => string }
  | { text: string }
  | { fail: ProviderErrorKind }
  | { hang: true }
  | { throws: string }
  /** One behaviour per call, in order; the last one repeats (used by the analysis tests). */
  | { sequence: FakeBehaviour[] };

export interface FakeProvider extends LlmProvider {
  calls: ProviderRequest[];
}

/** A provider that follows a script; `cost` moves the fake clock before it answers. */
export function fakeProvider(
  name: ProviderName,
  behaviour: FakeBehaviour,
  options: { enabled?: boolean; cost?: number; advance?: (ms: number) => void } = {},
): FakeProvider {
  const calls: ProviderRequest[] = [];
  return {
    name,
    enabled: options.enabled ?? true,
    calls,
    async generateJson(request): Promise<ProviderResult> {
      calls.push(request);
      if (options.cost && options.advance) options.advance(options.cost);
      let current: FakeBehaviour = behaviour;
      if ('sequence' in behaviour) {
        current = behaviour.sequence[Math.min(calls.length, behaviour.sequence.length) - 1];
      }
      if ('hang' in current) return new Promise<ProviderResult>(() => {});
      if ('throws' in current) throw new Error(current.throws);
      if ('fail' in current) return { ok: false, kind: current.fail };
      if ('text' in current) return { ok: true, text: current.text };
      if ('writer' in current) {
        const write = current.writer;
        const line = /^Products: (.*)$/m.exec(request.user)?.[1] ?? '[]';
        const ids = (JSON.parse(line) as { id: string }[]).map((p) => p.id);
        return {
          ok: true,
          text: JSON.stringify({ why: Object.fromEntries(ids.map((id) => [id, write(id)])) }),
        };
      }
      if ('answer' in current) return { ok: true, text: JSON.stringify({ why: current.answer }) };
      throw new Error('a sequence cannot contain another sequence');
    },
  };
}
