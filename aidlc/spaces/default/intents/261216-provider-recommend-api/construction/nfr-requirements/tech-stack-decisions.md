# Tech Stack Decisions — B4 recommend route and AI provider layer

Sources: `requirements.md`, the code knowledge base's `technology-stack` notes, the questions file (Q1, Q2) and the earlier provider decisions. The principle is the team's "zero new dependencies".

| Area | Decision | Why |
|---|---|---|
| Language and framework | TypeScript in strict mode, Next.js 16 route handler for `POST /api/recommend`; the route file is a thin wrapper around a function in `lib/` | NFR6 and NFR8: pure logic is testable without Next.js |
| AI calls | Plain `fetch` to the Gemini and Groq HTTP APIs; no SDK installed | NFR7 and the zero-dependency rule; fewer moving parts and no SDK surprises |
| Models | `gemini-3.8-flash` (variable `GEMINI_MODEL`) and `qwen/qwen3.8-27b` (variable `GROQ_MODEL`) | Google's model page; the owner's Groq console |
| Output format | Strict JSON requested from both providers, answer capped at 600 tokens, extra "thinking" off or at its lowest setting | NFR5.2, NFR5.3 and answer Q1 |
| Time control | An `AbortController` per call tied to one route deadline; a clock that tests can replace | NFR1.1, NFR1.2 |
| Cache | A `Map` in memory, at most 100 entries, 10-minute life, keyed by a SHA-256 hash (Node's built-in `crypto`) of the cleaned analysis and tier | NFR5.6, NFR5.8; answer Q2 |
| Daily cap and kill switch | One in-memory number with its UTC day; variables `LLM_DAILY_CALL_CAP` (default 300) and `LLM_DISABLED` | NFR5.4, NFR5.5 |
| Logging | One structured log line per call through `console`, with only the fields in NFR3.5 | NFR3.5 |
| Tests | `node:test` and `node:assert/strict`, fake providers and a fake `fetch`, written first, run by the existing `npm test` | NFR6 |
| Page | The existing client component calls a small client function with `fetch`; styling follows the project's Tailwind and brand rules | NFR8 |
| Dependencies | None added | NFR7 |

## Quality and process requirements

| ID | Requirement | Inherits | How it is checked |
|---|---|---|---|
| NFR6.1 | Tests for the pure logic (validation and cleaning, prompt building, answer parsing and checks, the template sentence, the cache, the daily cap and kill switch, provider order and the deadline) are written first and seen failing. | NFR6 | The Red run recorded in the code summary. |
| NFR6.2 | Providers and `fetch` are passed in, and the clock can be replaced, so tests run without a key, a network or real waiting. | NFR6 | No test needs an environment variable. |
| NFR6.3 | The route file has no test of its own; its logic lives in `lib/` and is covered there. | NFR6 | Review of the route file's size. |
| NFR7.1 | `npm test && npm run lint && npm run build` pass and all existing tests stay green. | NFR7 | The recorded verification command. |
| NFR8.1 | Strict-mode TypeScript, named exports in `lib/`, no React or Next.js imports in `lib/`. | NFR8 | Type check and lint. |
| NFR8.2 | The Next.js 16 guide for route handlers in `node_modules/next/dist/docs/` is read before the route is written. | NFR8 | Noted in the code summary. |
| NFR8.3 | Page changes use the project's Tailwind classes and brand colours only. | NFR8 | Review of the page diff. |

Alternatives rejected: an AI SDK (new dependency and surface area), a shared cache or rate-limit service such as Redis (cost and hosting are undecided), and a per-IP limiter (cannot be relied on on a serverless host).

Changes to the approved requirements (caching, the meaning of "stored", and the empty-step note) are listed as amendments A1 to A3 in the security document. The cache key is an HMAC-SHA256 made with Node's built-in `crypto` and a random secret created when the process starts.
