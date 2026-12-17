# Security test instructions

## 1. Keys stay out of the browser bundle (NFR2.2, SPEC §13 T8)

After `npm run build`, from the workspace root:

```bash
grep -rl "GEMINI_API_KEY" .next/static
grep -rl "GROQ_API_KEY" .next/static
grep -rl "generativelanguage" .next/static
grep -rl "api.groq.com" .next/static
```

Each must print nothing. Also confirm no `NEXT_PUBLIC_` variable holds a key (`grep -rn "NEXT_PUBLIC_" .env.example lib app`).

A search for `x-goog-api-key` finds one chunk. It is the pre-existing MediaPipe `tasks-vision` telemetry code, which sets a header named `x-goog-api-key` for a request to `odml.pa.googleapis.com`; the value is a runtime property of that library, not a key from this project. Treat only a hit for the four strings above as a failure.

## 2. No photo in logs, errors or storage (NFR2.1, NFR5.1)

- Automated: `__tests__/analyzeService.test.ts` ("log lines hold only the allowed fields and never the photo, its size, answer text or a key") and the error-body tests.
- Static: `grep -n "console\.\|writeFile\|from 'node:fs'" lib/analyzeService.ts lib/analyzeUpload.ts app/api/analyze/route.ts` should show only the single `console.log(JSON.stringify(line))` of the closed-field log line.
- Live: in the host's log view after a real upload, every line has only `source`, `outcome`, `attempts`, `ms` (or `provider`, `outcome`, `ms`).

## 3. Key handling

- Keys only in `.env.local` and host environment variables; `git status` must not list `.env.local`; `.env.example` holds names only.
- Error bodies contain only the fixed friendly messages (`__tests__/analyzeService.test.ts`).
- Provider requests send keys in headers, never in a URL (`__tests__/llmProviders.test.ts`).

## 4. Input handling

`__tests__/analyzeUpload.test.ts` covers type by magic bytes, the 4 MB stream limit and a lying length. `__tests__/contract.test.ts` and `__tests__/analyzeSummary.test.ts` cover the untrusted model answer.
