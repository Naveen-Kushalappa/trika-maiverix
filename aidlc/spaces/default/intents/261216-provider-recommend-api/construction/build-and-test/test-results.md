# Test Results — B4 recommend route and AI provider layer

Run in this stage on 2026-12-17, branch `feat/B4-api-recommend`, Node v22.23.1, from the workspace root. Each distinct command was run once. `npm ci` was not run (no reinstall). `.env.local` was never opened.

## Build status

| Command | Exit | Result |
|---|---|---|
| `npm run build` | 0 | Success. Next.js 16.5.1 (Turbopack), compiled in 730 ms, TypeScript finished, 17 static pages generated. Route table lists `ƒ /api/recommend` (dynamic) beside `ƒ /api/analyze`. |
| `npx tsc --noEmit` | 0 | Success, no output. |
| `npm run lint` | 0 | 0 errors, 12 warnings (9 unused-variable warnings in `__tests__/cameraCapture.test.ts`, 3 unused `eslint-disable` directives in `app/upload/page.tsx`); none in files this work wrote. |

## Test results

| Command | Exit | Total | Passed | Failed | Skipped | Cancelled |
|---|---|---|---|---|---|---|
| `npm test` (the whole suite) | 0 | 229 | 229 | 0 | 0 | 0 |
| `node scripts/run-tests.mjs` on the nine files of this work (`readLimited`, `recommendInput`, `recommendWhy`, `llmConfigBudgetCache`, `llmProviders`, `recommendService`, `recommendClient`, `recommendSecurity`, `recommendations`) | 0 | 122 | 122 | 0 | 0 | 0 |

The second command is a subset of the first (same tests, scoped to this work); it is reported as the stage-level unit-test command from `unit-test-instructions.md` and is not added to the totals. There are no per-unit instruction files (zero-Unit stage).

Per-file test counts (counted from the `test(` calls): readLimited 9, recommendInput 13, recommendWhy 21, llmConfigBudgetCache 14, llmProviders 13, recommendService 26, recommendClient 5, recommendSecurity 9, recommendations 12 (total 122).

Failure details: none.

Discrepancy with the Code Summary: `code-summary.md` records 227 whole-suite tests and 120 in the scoped command (recommendWhy 20, recommendService 25). The run here gives 229 and 122, with one more test in each of those two files. Nothing failed; the summary's figures were simply written before two tests were added.

## Coverage report

Not produced. The team waived the framework's 80% line-coverage floor for this hackathon and the project has no coverage tool (no `c8`, `nyc` or coverage script), so there is no coverage command to run. This is an explanatory N/A, not a failure (matrix row COV-1).

## Browser behavior

No check in this stage ran in a real browser engine. Every automated test runs in Node (`node:test`), including the client wrapper tests, which call `recommendClient.ts` with a fake `fetch`. The page `app/recommendations/page.tsx` was inspected as source only; its rendering has not been exercised in any browser or DOM emulator.

## Other applicable checks

### T8 client bundle grep (after the build, over `.next/static`, 31 files)

| Pattern | Matches in `.next/static` | Matches in `.next/server` |
|---|---|---|
| `GEMINI_API_KEY` | none | 1 chunk (+ its `.map`): `chunks/[root-of-the-server]__1doapc47z91ry._.js` |
| `GROQ_API_KEY` | none | same chunk (+ map) |
| `generativelanguage` | none | same chunk (+ map) |
| `api.groq.com` | none | same chunk (+ map) |
| `x-goog-api-key` | 1 file: `chunks/42hec6ocegf8j.js` (1 occurrence) | same chunk (+ map) and the SSR MediaPipe chunk `chunks/ssr/node_modules_@mediapipe_tasks-vision_vision_bundle_mjs_...js` (+ map) |

Classification of the `x-goog-api-key` match in the client chunk: not a leak, a third-party library string. Evidence: the text around the match is `...this.u.send({url:"https://odml.pa.googleapis.com/v1/log",Fa:"POST",ea:1e4,body:d,Ia:2,Ea:{"Content-Type":"application/x-protobuf","x-goog-api-key":this.m},withCredentials:!1},...` followed by a `Logging failed with HTTP error` message, i.e. the library's own logging client. The identical statement (`pa.googleapis.com/v1/log ... "x-goog-api-key":this.m ... Logging failed with HTTP error`) is in `node_modules/@mediapipe/tasks-vision/vision_bundle.mjs`. Our code only mentions `x-goog-api-key` in `lib/llm/gemini.ts` (a comment and the server-side header), which the client chunk does not import. `lib/faceCheck.ts` already imported `@mediapipe/tasks-vision` at `HEAD`, so the chunk is not new. The four patterns that would indicate a leak (key names, provider hosts) are absent from `.next/static`. The server chunk holding them is expected.

### Key-shaped string scan (names only)

`grep -rIl -E "AIza[0-9A-Za-z_-]{20,}|gsk_[0-9A-Za-z]{20,}"` over the repository (excluding `node_modules`, `.next`, `.git`, `.env.local`) matched one file, `__tests__/llmProviders.test.ts`, lines 8 and 9: two constants named `GEMINI_KEY` and `GROQ_KEY`. The values were not printed; each contains the word "test", so they are fixture values. `.env.example` is tracked-ready (`!.env.example` in `.gitignore`) and `.env.local` is ignored (`git check-ignore` confirms the `.env*` rule).

### NFR1.3 and NFR1.4 timing (ad hoc, real clock, instant fake providers, real catalogue)

Scratch script (not in the repository) at `/private/tmp/claude-502/s/175779769059/scratchpad/timing.mts`, run with `node --experimental-transform-types`, 200 runs:

- First call (validate, B3 choice, prompt, parse, sentence checks including the B6 guard, assemble): median 0.27 ms, p95 0.53 ms, max 45.48 ms. Status 200, 4 products, 1 Gemini call.
- Identical second call (cache hit): median 0.04 ms, p95 0.11 ms, max 0.30 ms; the Gemini call count stayed at 1.

### Live provider checks and host checks

Not run: they need the owner's keys or a deployed host (see matrix rows LIVE-1 to LIVE-6).

## Loop-Back Log

No loop-back occurred.
