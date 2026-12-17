# Test results — AM/PM routine

Run on 2026-12-17, branch `feat/S1-am-pm-routine`, from the workspace root. Each distinct command was run once. The stage-level `unit-test-instructions.md` command (`node scripts/run-tests.mjs __tests__/routine.test.ts`) is a subset of `npm test`, so it was not run again here; the developer ran it before and after the module existed (Red 0 of 1 files loaded, Green 7 of 7 pass).

## Commands

| Command | Exit | Result |
|---|---|---|
| `npm test` | 0 | tests 331, pass 331, fail 0, cancelled 0, skipped 0 |
| `npm run lint` | 0 | 12 problems: 0 errors, 12 warnings, none from files of this work |
| `npm run build` | 0 | Next.js compiled successfully; `/recommendations` is a static page |
| `npx tsc --noEmit` | 0 | no output |

## Failure details

None.

## Coverage

No coverage tool in the project, and the team waived the 80% floor. No figure is reported.

## Bundle and contract checks

| Check | Result |
|---|---|
| `grep -rl "GEMINI_API_KEY\|GROQ_API_KEY\|generativelanguage\|api.groq.com" .next/static` | no match for any of the four |
| `git diff --stat HEAD -- package.json package-lock.json` | no diff (no new dependency) |
| `git diff --stat HEAD -- SPEC.md` | 1 insertion: the §15 row; §8 untouched |

## Page check (real browser engine: the in-app browser pane)

With a saved oily/acne analysis, `/recommendations` showed the morning card (cleanser, treatment, moisturiser, sunscreen) and the night card (cleanser, treatment, moisturiser); sunscreen was in the morning card only; the routine stayed after choosing the Budget tab. This was one manual run, not an automated test.
