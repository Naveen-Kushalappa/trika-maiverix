# Build instructions — A3, A4 and A5 real skin analysis

Run everything from the workspace root. Node 22 or newer is required (this run used Node v22.23.1).

## 1. Install

```bash
npm install
```

No dependency was added by this work: `package.json` and `package-lock.json` have no diff.

## 2. Environment

Nothing is needed to build or run the tests. To run the route against the real providers, put the keys in `.env.local` (never committed, never printed):

| Variable | Purpose | Default |
|---|---|---|
| `GEMINI_API_KEY` | first vision provider | none (provider skipped) |
| `GROQ_API_KEY` | fallback vision provider | none (provider skipped) |
| `GEMINI_MODEL`, `GROQ_MODEL` | model names | from `lib/llm/config.ts` |
| `LLM_ANALYZE_DAILY_CAP` | photo-analysis calls per UTC day, whole number of at least 1 | 150 |
| `LLM_DISABLED` | `1` switches off photo analysis and the recommendation sentences | unset |

Host environment variables must match `.env.local`. Keys are read only in `lib/llm/config.ts`, on the server.

## 3. Checks and build

Run each once, in this order:

```bash
npm test
npm run lint
npm run build
npx tsc --noEmit
```

- `npm test` runs `node --experimental-transform-types --test '__tests__/**/*.test.ts'`.
- `npm run lint` is `eslint`; 0 errors are required, warnings do not fail it.
- `npm run build` is `next build` (Next.js 16.5.1); it type-checks and lists `/api/analyze` as a dynamic route.
- `npx tsc --noEmit` is the stand-alone type check.

## 4. Build verification

- All four commands exit 0.
- The route table shows `ƒ /api/analyze` and `ƒ /api/recommend`.
- Bundle check (see `security-test-instructions.md`): no key name or provider host in `.next/static`.

## 5. Troubleshooting

- `--experimental-transform-types` unknown: Node is older than 22. Upgrade Node.
- Build fails on a type error in `app/upload/page.tsx`: the page must not import `lib/analyze*` server modules or `lib/llm`; `__tests__/recommendSecurity.test.ts` also fails in that case.
- Route answers `analysis_unavailable` locally: `LLM_DISABLED=1` is set, or neither key is in `.env.local`.
- Route answers `analysis_busy`: the in-memory daily cap is reached; restart the dev server or raise `LLM_ANALYZE_DAILY_CAP`.
- Stale `.next/`: delete it and rebuild before running the bundle grep.
