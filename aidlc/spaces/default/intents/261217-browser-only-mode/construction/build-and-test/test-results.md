# Test results — Browser-only mode

> **Written after development.** Run on 2026-12-17 on today's code, branch `fix/image-hosts` (level with `origin/main`).

| Command | Exit | Result |
|---|---|---|
| `npm test` | 0 | tests 443, pass 443, fail 0 |
| `node --experimental-transform-types --test __tests__/browserAnalysis.test.ts` | 0 | tests 5, pass 5, fail 0 |
| `npm run lint` | 0 | 12 problems: 0 errors, 12 warnings, none from this work |
| `npm run build` | 0 | compiled successfully |
| `npx tsc --noEmit` | 0 | no output |

## Failure details

None.

## Coverage

No coverage tool; the team waived the 80% floor.

## Not run

The end-to-end browser path (flag set, real photo, no `/api/analyze` request) was not run in this session.
