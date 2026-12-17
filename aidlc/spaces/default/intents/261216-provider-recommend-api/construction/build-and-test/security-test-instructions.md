# Security Test Instructions — B4 recommend route and AI provider layer

Optional file for the Standard strategy, written because this is a `security-patch` scope and the NFR Requirements include a security document (NFR2.x, NFR3.x). It covers the keys, what is sent to providers, what is logged, and test T8 (SPEC §13).

## Automated checks (run by `npm test`)

| Rule | Test file and name | Runs in |
|---|---|---|
| NFR2.1 only `lib/llm/config.ts` reads the environment or names a key variable | `recommendSecurity.test.ts`: "only lib/llm/config.ts reads the environment or names a key variable"; `llmConfigBudgetCache.test.ts` config tests | Node |
| NFR2.2 no client component reaches the provider layer; no `NEXT_PUBLIC_` key name | `recommendSecurity.test.ts`: import-graph walker (and its self-check that the walker follows relative, `@/` and dynamic imports) and the `NEXT_PUBLIC_` scan | Node |
| NFR2.3 a key echoed by a failing fetch reaches neither response nor log | `llmProviders.test.ts` "the text of a failing fetch ... never comes back"; `recommendService.test.ts` "no key, IP value or analysis text reaches a response or a log line" | Node |
| NFR2.4 Gemini key in `x-goog-api-key`, Groq key in `Authorization`, neither in the URL | `llmProviders.test.ts` request tests | Node |
| NFR2.5 `.env.example` holds the seven names with empty values | `recommendSecurity.test.ts` (the `.env.example` assertions) | Node |
| NFR3.1, NFR3.2 only the allowed fields reach a provider; summary cut to 500, zones filtered, summary inside `<untrusted_summary>` | `recommendWhy.test.ts` prompt tests; `recommendInput.test.ts` | Node |
| NFR3.3 no `node:fs`, `node:child_process`, database or storage import in the new modules | `recommendSecurity.test.ts` "import only relative files and node:crypto" | Node |
| NFR3.6 32 KB limit on real bytes | `readLimited.test.ts` | Node |
| NFR3.7 medical-claim and other-product checks | `recommendWhy.test.ts` | Node |
| NFR3.8 no IP or forwarding header is read or logged | `recommendSecurity.test.ts` "no module reads the caller's address or forwarding headers"; `recommendService.test.ts` log tests | Node |

## T8 manual check: no key in the browser bundle (run after every `npm run build`)

```bash
cd <workspace root>
for p in GEMINI_API_KEY GROQ_API_KEY generativelanguage api.groq.com x-goog-api-key; do
  echo "== $p"; grep -rl -- "$p" .next/static || echo "  no matches"
done
```

Expected: no match for the first four patterns. `x-goog-api-key` may match one chunk that belongs to MediaPipe. Verify that claim rather than assume it:

```bash
grep -o -E ".{220}x-goog-api-key.{160}" .next/static/chunks/<the matching chunk>.js
grep -o -E ".{100}x-goog-api-key.{100}" node_modules/@mediapipe/tasks-vision/vision_bundle.mjs
```

The surrounding text should be the library's own logging call (`https://odml.pa.googleapis.com/v1/log`, header `x-goog-api-key` set to the library's own `this.m` value). Anything else, or a match for the other four patterns in `.next/static`, is a failure. The same patterns do appear under `.next/server`, which is expected.

Also check by hand once on the built app: open the browser's network and sources panels on `/recommendations`, and confirm the page calls only `/api/recommend` on its own origin and no request or source contains a key.

## Key and secret hygiene

- `git check-ignore -v .env.local` should show the `.env*` rule; `.env.example` is allowed by the `!.env.example` line and must be committed.
- Scan the repository for key-shaped strings (print file names only, never matched text):

  ```bash
  grep -rIl -E "AIza[0-9A-Za-z_-]{20,}|gsk_[0-9A-Za-z]{20,}" --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=.git --exclude=.env.local .
  ```

  Expected: only `__tests__/llmProviders.test.ts`, which holds two fake fixture keys (their values contain the word "test"). Any other file is a finding.
- Never open or print `.env.local` in a test, script or log.

## Log rules (NFR3.5, NFR3.8, NFR5.10)

Each route call writes one summary line `{source, outcome, ms}` plus at most one line per failed provider attempt `{provider, outcome, ms}`; nothing else (no body, analysis, prompt, answer, IP, key or product id). Refused requests (bad JSON, bad input, too large) write no line. When a host is chosen, read a sample of its request logs once to confirm no body or key appears and to note IP retention (the README note says the host may record IPs).

## Provider-side checks (manual, owner)

- Google AI Studio monthly spend cap and prepaid balance set (NFR5.7): target figures ₹300 cap, ₹500 prepaid with auto-reload off.
- `LLM_DISABLED=1` makes every answer use template sentences and makes no provider call (also automated).
