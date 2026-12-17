# Build Instructions — B4 recommend route and AI provider layer

Run everything from the workspace root. Node 22 or newer is required (the machine used for the recorded run has Node v22.23.1).

## Dependencies

```bash
npm ci
```

No dependency was added by this work (`package.json` and `package-lock.json` have no diff). `npm ci` was not re-run in this stage; `node_modules/` was already installed.

## Environment setup

- Nothing is needed to build, lint, type-check or run the unit tests: the tests use fake providers, a fake `fetch` and a fake clock, and read no key.
- To run the live route or the live check, create `.env.local` (git-ignored) from `.env.example` and fill in `GEMINI_API_KEY` and `GROQ_API_KEY`. The other five variables (`GEMINI_MODEL`, `GROQ_MODEL`, `LLM_MAX_OUTPUT_TOKENS`, `LLM_DAILY_CALL_CAP`, `LLM_DISABLED`) may stay empty: defaults are `gemini-3.8-flash`, `qwen/qwen3.8-27b`, 600 tokens, 300 calls a day, kill switch off.
- Never prefix a key variable with `NEXT_PUBLIC_`. Never print or commit a key.

## Build commands

| Step | Command | Expected |
|---|---|---|
| Unit tests | `npm test` | exit 0, 229 pass, 0 fail |
| Lint | `npm run lint` | exit 0 (warnings allowed; 0 errors) |
| Type check | `npx tsc --noEmit` | exit 0, no output |
| Production build | `npm run build` | exit 0; route table lists `ƒ /api/recommend` |

The team's pre-PR command is `npm test && npm run lint && npm run build`.

## Build verification

1. The build output ends with a route table that includes `ƒ /api/recommend` (dynamic) next to `ƒ /api/analyze`.
2. After the build, run the client bundle greps in `security-test-instructions.md` over `.next/static`.
3. `git status` shows no change to `package.json` or `package-lock.json`.

## Infrastructure as code

None in this work (no IaC root changed), so no `terraform`, `cdk` or `cfn-lint` checks apply.

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `npm test` says `--experimental-transform-types` is unknown | `npm test` passes the flag directly; on a Node newer than 22 that no longer knows it, run `node scripts/run-tests.mjs` instead, which adds the flag only when Node still accepts it |
| Tests fail with a type-stripping or syntax error | Node older than 22; upgrade Node |
| `next build` prints `Environments: .env.local` | Normal: Next loads the file if it exists. The tests and the client bundle never read it |
| `x-goog-api-key` found in `.next/static` | Expected: it comes from the MediaPipe library (see `security-test-instructions.md`); investigate only if it appears in a chunk that is not the MediaPipe one |
| Lint warnings (12) | Pre-existing, in `__tests__/cameraCapture.test.ts` and `app/upload/page.tsx`; none are in files this work wrote |
