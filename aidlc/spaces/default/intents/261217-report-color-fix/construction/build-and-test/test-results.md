# Test results — Report color-token fix

Run on 2026-12-17, branch `fix/image-hosts` (level with `origin/main`), from the workspace root, on the code as it stands today. Each distinct command was run once.

## Commands

| Command | Exit | Result |
|---|---|---|
| `npm test` | 0 | tests 443, pass 443, fail 0, cancelled 0, skipped 0 |
| `node --experimental-transform-types --test __tests__/brand-colors.test.ts` | 0 | tests 8, pass 8, fail 0 |
| `npm run lint` | 0 | 12 problems: 0 errors, 12 warnings, none introduced by this work |
| `npm run build` | 0 | Next.js compiled successfully |
| `npx tsc --noEmit` | 0 | no output |

## Failure details

None.

## Coverage

No coverage tool in the project, and the team waived the 80% floor. No figure is reported.

## Raw-colour check

`grep -rE "zinc-|text-black|red-100|yellow-100|gray-100|purple-"` over `app/report/page.tsx`, `app/_components/ContentPage.tsx`, `Copyright.tsx`, `SiteFooter.tsx`, `SiteHeader.tsx` and `app/privacy/page.tsx` found no match.

## Contract checks

| Check | Result |
|---|---|
| `git diff -U0 origin/main -- package.json` | no diff (no new dependency) |
| `git diff -U0 origin/main -- SPEC.md` | four hunks, at the US-2 and US-3 acceptance criteria lines, a new §15 row and the §16 close-out (commit `1309d1e`); none touches the §8 contract text. This work changed no part of SPEC |

## Not run

The manual light and dark visual check (plan Step 11) was not run in this session.
