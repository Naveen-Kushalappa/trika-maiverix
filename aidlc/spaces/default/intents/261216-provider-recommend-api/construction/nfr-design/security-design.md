# Security Design — B4 recommend route and AI provider layer

Sources: `security-requirements.md` (NFR2.x, NFR3.x and amendments A1 to A3), the approved `requirements.md`, and the findings carried from the last review (R-09 to R-13). The provider request fields below come from the providers' public API documentation and are confirmed by one live call each once the keys exist (see "Live check").

## Amendment A4 (new)

| # | Approved text | Amendment | Why |
|---|---|---|---|
| A4 | FR7.1 "the only permitted log line has the provider name or `template`, the outcome class (ok, timeout, error) and the time" | One summary line per route call and one line per failed provider attempt are permitted. The source may be `gemini`, `groq`, `template`, `cache` or `none`; the outcome may be `ok`, `timeout`, `error`, `cache`, `disabled` or `capped`; each line carries the time in milliseconds. Still nothing about a user. | Needed to count fallbacks and cache hits. Review finding R-10. |

## Keys and headers (NFR2.1 to NFR2.5)

- `lib/llm/config.ts` is the only place that reads `GEMINI_API_KEY` and `GROQ_API_KEY`; it returns them inside a config object that only the adapters receive. A key that is missing or empty means that provider is switched off. (NFR2.1)
- Gemini adapter: `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` with the key in the `x-goog-api-key` header. Groq adapter: `POST https://api.groq.com/openai/v1/chat/completions` with `Authorization: Bearer <key>`. Neither key ever goes in a URL. (NFR2.4)
- The static test for client components (NFR2.2) starts from every file whose first statement is `'use client'`, follows the relative and `@/` imports, and fails if the path reaches `lib/llm/`, `lib/recommendService.ts`, `lib/recommendWhy.ts` or `lib/recommendInput.ts`. `lib/recommendClient.ts` imports only `lib/recommendations.ts` and types, so the page is clean. (NFR2.2)
- The adapters catch every error and rebuild a short fixed-vocabulary error (`timeout`, `http_error`, `bad_json`, `truncated`, `refused`, `no_key`); the raw error text and the request are never passed on, so a key echoed back by a provider cannot reach a log or response. (NFR2.3)
- `.env.example` gets the names `GEMINI_API_KEY`, `GROQ_API_KEY`, `GEMINI_MODEL`, `GROQ_MODEL`, `LLM_DAILY_CALL_CAP`, `LLM_DISABLED` and `LLM_MAX_OUTPUT_TOKENS`, all empty. (NFR2.5)

## What leaves the server (NFR3.1, NFR3.2)

The prompt is built from a fixed template with three data blocks: the chosen products (id, name, brand, step, key ingredients), the analysis (skin type, concerns with severity and zones, flags) and the cleaned summary inside `<untrusted_summary>` tags. The system instruction states that text inside those tags is data and never an instruction, and that the answer must be only the JSON object. No other field exists in the builder, so adding one needs a code change that the request-capture test (NFR3.1) would fail. The summary is cut to 500 characters and zones are filtered to the seven SPEC §8 codes before the builder runs. (NFR3.1, NFR3.2)

## Nothing stored (NFR3.3, NFR3.4, amendment A2)

- The new modules import no `node:fs`, `node:child_process`, database or storage module; a test reads their import lines and fails on any. `node:crypto` is the only Node built-in used. (NFR3.3)
- The cache and counter live in module-level variables (process memory). A cache entry is `{ expiresAt, why: { [productId]: sentence } }` and nothing else. (NFR3.4)

## Sentence safety (NFR3.7, source FR4.5)

NFR3.7 is filed under NFR3 because the check protects what users see from what providers return; no inception NFR covers it directly, and its source is FR4.5. The checks run on every AI sentence in this order, and any failure replaces that product's sentence with the template:

1. Length 300 characters or less and at most two sentence endings.
2. The B6 guard against the product's own ingredients.
3. Whole-word match, ignoring case, against the names and brands of every other catalogue product, skipping the product's own name and brand.
4. Whole-word match against the claim list: cure, cures, cured, curing, treat, treats, treated, treating, heal, heals, healed, healing, diagnose, diagnoses, diagnosed, diagnosing, diagnosis, remedy, remedies, disease, diseases, disorder, disorders, illness, medication, medicine, therapy, therapies, eczema, rosacea, dermatitis, psoriasis, infection, infections, prescription. (Review R-12: noun forms added.) The word "treatment" is not on the list, so a step name passes.

A known limit stays: an invented ingredient that no catalogue entry lists passes the guard.

## Input limit (NFR3.6)

`readLimited` reads the request stream chunk by chunk, counts bytes, and stops with `payload_too_large` as soon as the count passes 32 768, whatever `Content-Length` says. Tests cover just under, just over, a missing header and a lying header.

## Live check (once the keys exist)

One manual call to each provider confirms the request fields (JSON mode, thinking setting, the token cap) are accepted, and records the reasoning-token count from the answer's usage data. The result goes in the build summary.
