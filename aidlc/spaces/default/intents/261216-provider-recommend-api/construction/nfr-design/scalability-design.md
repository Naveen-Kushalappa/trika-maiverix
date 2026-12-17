# Scalability and Spend Design — B4 recommend route and AI provider layer

Sources: `scalability-requirements.md` (NFR5.x) and the module map. Load is a demo, so the design is about bounding memory and cost.

## Provider requests (NFR5.1 to NFR5.3)

- **Calls:** the service calls each provider at most once; there is no retry loop. (NFR5.1)
- **Answer size:** both requests set the cap from `LLM_MAX_OUTPUT_TOKENS` (default 600, accepted range 200 to 1200, otherwise the default). Gemini: `generationConfig.maxOutputTokens`. Groq: `max_completion_tokens`. (NFR5.2)
- **Reasoning:** Gemini request carries `generationConfig.thinkingConfig.thinkingLevel: "minimal"`, which Google's docs say is not a guarantee that thinking is off. Groq request carries `reasoning_effort: "none"` and `reasoning_format: "hidden"` (the Qwen 3 models accept `none`). Because reasoning can still use part of the cap, a cut-off answer (Gemini finish reason `MAX_TOKENS`, Groq finish reason `length`) is a provider failure (NFR4.6), and the live check records the reasoning-token count so the cap can be raised through the environment variable without a code change. (NFR5.3, review R-13)
- Both requests set a low temperature (0.2) and ask for JSON: Gemini with `responseMimeType: "application/json"` and a `responseJsonSchema` for `{ why: { <id>: string } }`; Groq with `response_format: { type: "json_object" }` plus the schema stated in the prompt (the schema mode is not assumed for this model). The answer is validated by our own parser in every case, so a provider that ignores the schema only causes a template fallback. (NFR5.2)

## The daily cap and kill switch (NFR5.4, NFR5.5)

`lib/llm/budget.ts` keeps `{ day, count }`. `tryTake()` first compares today's UTC date with `day` (a new day resets `count` to 0), then returns false when `count` has reached the cap, otherwise adds one and returns true. The service calls it immediately before each real provider call, so a skipped provider takes nothing and a cache hit or refused request counts nothing. An invalid `LLM_DAILY_CALL_CAP` (not a whole number from 1 up) means 300. `LLM_DISABLED=1` is checked first and short-circuits to the template. (NFR5.4, NFR5.5)

## The cache (NFR5.6, NFR5.8, NFR5.11, NFR5.12; review R-09, R-11)

- **Key:** HMAC-SHA256, made with Node's `crypto` using 32 random bytes created when the module loads, over the text `JSON(cleanedAnalysis) + "|" + tier`. The secret never leaves the process, so the key cannot be rebuilt from outside and is not a plain SHA-256 of user text. (NFR5.6)
- **Value:** the map from product id to accepted sentence, plus its expiry time. It holds no analysis text and no IP address. (NFR5.6)
- **Bounds:** at most 100 entries; when full, the oldest entry (the first in the `Map`'s insertion order) is deleted. Each entry lasts 10 minutes, checked when it is read; expired entries are removed when found. (NFR5.6, NFR5.8)
- **What gets cached:** only a "complete" answer, defined as: the sentences came from one provider answer that parsed, was not cut off, and every chosen product has an accepted AI sentence. An answer that is mixed with template sentences, a template-only answer, a kill-switch or cap answer and any failed call are never cached. The log source of a cached answer is the provider that wrote it on the first call, and a later hit logs `cache`. (NFR5.12)
- **On a hit:** served even when `LLM_DISABLED=1` or the cap is reached, because no provider is called, and a hit takes nothing from the cap. (NFR5.11)
- The products are chosen again by B3 on every request, so a cached entry can never change which products are shown. A cached sentence whose product is no longer chosen is simply unused.

## Instances (NFR5.8, NFR5.9)

All state is module-level and bounded (one cache of at most 100 entries, one counter). With several instances each has its own, so the cap and the cache are per instance. The prepaid balance and Google spend cap (NFR5.7) are the shared limit; the pre-demo check is written in the README's environment note.
