# Build instructions — Demo load readiness

## Prerequisites

- Node 22 or newer and `npm install` (no new dependency was added).
- Provider keys (`GEMINI_API_KEY`, `GROQ_API_KEY`) only for the real load run; they stay in `.env.local` locally and in the host's environment variables.

## Build commands

Run from the workspace root:

```bash
npm test
npm run lint
npm run build
npx tsc --noEmit
```

## Build verification

- `npm test` exits 0 with every test passing, including `__tests__/loadTest.test.ts` and the updated limit, cap, retry and route tests.
- `npm run lint` exits 0 with no errors (12 warnings existed before this work).
- `npm run build` exits 0; `npx tsc --noEmit` prints nothing.
- `grep -rl "GEMINI_API_KEY\|GROQ_API_KEY\|generativelanguage\|api.groq.com" .next/static` finds nothing.

## Load run (the demo gate)

After `npm run build`, start a production server on a spare port with the keys loaded by Node and run the script from the workspace root:

```bash
node --env-file=.env.local node_modules/next/dist/bin/next start -p 3125
node scripts/load-test.mjs http://localhost:3125 --route recommend --users 50
node scripts/load-test.mjs http://localhost:3125 --route analyze --users 50 --photo path/to/a-real-face.jpg
```

Use the deployed URL instead of `http://localhost:3125` to test the real site; the day before the demo is the time to do it. The script exits 1 on any 5xx, any network error or a 95th percentile over 7 s (recommend) or 20 s (analyze). Start a fresh server for every run, so the answer cache cannot make a second run look faster. To see the degraded path, start the server with `LLM_DISABLED=1`.

## Troubleshooting

- `port 3125 busy`: an earlier server is still running; stop it by its port (`lsof -ti :3125`), not by name (the process is called `next-server`).
- Many answers on template sentences: Gemini was slower than the 5.8 s window; check the Google quota and the server log lines (`source` and `outcome`).
- A 503 from `/api/analyze`: both providers failed; the page covers it with the browser-side analysis when one exists.
