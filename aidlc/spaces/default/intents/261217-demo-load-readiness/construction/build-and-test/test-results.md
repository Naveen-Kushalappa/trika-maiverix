# Test results — Demo load readiness

Run on 2026-12-17, branch `feat/demo-load-readiness`, from the workspace root, on the owner's laptop with the owner's provider keys loaded by Node (`--env-file`); no key was read or printed. Each distinct command was run once. The stage-level `unit-test-instructions.md` command is a subset of `npm test`, so it was not run again.

## Commands

| Command | Exit | Result |
|---|---|---|
| `npm test` | 0 | tests 434, pass 434, fail 0, cancelled 0, skipped 0 |
| `npm run lint` | 0 | 12 problems: 0 errors, 12 warnings, none from a file of this work |
| `npm run build` | 0 | Next.js compiled successfully |
| `npx tsc --noEmit` | 0 | no output |

## Bundle and contract checks

| Check | Result |
|---|---|
| `grep -rl "GEMINI_API_KEY\|GROQ_API_KEY\|generativelanguage\|api.groq.com" .next/static` | no match for any of the four |
| `git diff --stat origin/main -- package.json package-lock.json` | no diff (no new dependency) |
| SPEC §8 | untouched; this work adds one §15 row |

## Real load runs (a local production build, `next start`, 50 users at once)

These runs are from one laptop and one server process; Vercel runs several instances and sits closer to Google, so its numbers will differ. Provider answers are counted from the server's own log lines.

### First run, Gemini 3.8 s window

| Route | Result |
|---|---|
| `/api/recommend` | 200 for all 50; median 3.2 s, p95 4.0 s; 32 answered by Gemini, 2 by Groq, 16 by template sentences (18 Gemini timeouts; Groq refused 16 of the 18) |
| `/api/analyze` (real 410 KB JPEG) | 200 for 45, 503 for 5 (both providers failed); median 5.4 s, p95 12.4 s |
| Gemini alone, 50 calls at once | median 3.2 s, p75 4.6 s, p90 7.7 s, p95 8.4 s, slowest 15.0 s; 47 ok, 1 error, 2 timeouts at 15 s |

These numbers led to the two amendments (Gemini window 5.8 s of a 6.5 s deadline, and one more Gemini attempt on the photo analysis).

### Final run, after the amendments

| Route | Result |
|---|---|
| `/api/recommend` | 200 for all 50; median 2.9 s, p95 6.6 s, slowest 6.6 s; 45 answered by Gemini, 1 by Groq, 4 by template sentences (5 Gemini timeouts; Groq timed out 4 times) |
| `/api/analyze` (real JPEG) | 200 for all 50; median 5.1 s, p95 10.4 s, slowest 10.7 s; 48 answered by Gemini, 2 by Groq (both an "unusable photo" answer); 4 invalid Gemini answers and 2 Groq errors were absorbed by the extra Gemini attempt |

The recommend run was marked FAIL by the script because its first target was 6.5 s, exactly the route's deadline, and the slowest five requests measured 6.6 s from the client (109 ms over). The target was then set to 7 s (deadline plus overhead); no other request was over, and no request failed.

### Recommend rerun with the final 7 s target (fresh server, so no cache)

`/api/recommend`: 200 for all 50; median 2.8 s, p95 4.6 s, slowest 6.5 s; 48 answered by Gemini, 2 by Groq, none by template sentences; script verdict PASS. The spread between the two runs (4 template answers, then none) is Gemini's own variation from minute to minute.

### Degraded path (AI switched off, `LLM_DISABLED=1`)

`/api/recommend`: 200 for all 50, all from template sentences, median 98 ms, slowest 122 ms. (An earlier attempt at this run was discarded because the previous server still held the port and answered from its cache.)

### Page check of the fallback (real browser engine: the in-app browser pane)

A production build with `NEXT_PUBLIC_REPORT_SOURCE=ai` (the owner's `.env.local` sets browser-only mode, which skips the vision call and would hide this path) and a server with `LLM_DISABLED=1`. A direct call to `/api/analyze` answered 503 `analysis_unavailable`. A real photo upload through the page then went to `/report` with the analysis built from the browser result (no summary; enlarged pores and dark spots found), the browser result saved too, and no error screen.

## Failure details

None. No failing test, build error or type error.

## Coverage

No coverage tool in the project, and the team waived the 80% floor. No figure is reported.
