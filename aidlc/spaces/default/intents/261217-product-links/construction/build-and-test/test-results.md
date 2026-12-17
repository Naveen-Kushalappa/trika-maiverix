# Test results — Product links

Run on 2026-12-17, branch `feat/product-links`, from the workspace root. Each distinct command was run once. The stage-level `unit-test-instructions.md` command (`node scripts/run-tests.mjs __tests__/productLinks.test.ts`) is a subset of `npm test`, so it was not run again here.

## Commands

| Command | Exit | Result |
|---|---|---|
| `npm test` | 0 | tests 356, pass 356, fail 0, cancelled 0, skipped 0 |
| `npm run lint` | 0 | 12 problems: 0 errors, 12 warnings, none from a file of this work |
| `npm run build` | 0 | Next.js compiled successfully |
| `npx tsc --noEmit` | 0 | no output |

## Failure details

None.

## Coverage

No coverage tool in the project, and the team waived the 80% floor. No figure is reported.

## Bundle and contract checks

| Check | Result |
|---|---|
| `grep -rl "GEMINI_API_KEY\|GROQ_API_KEY\|generativelanguage\|api.groq.com" .next/static` | no match for any of the four |
| `git diff --stat origin/main -- package.json package-lock.json` | no diff (no new dependency) |
| `git diff -U0 origin/main -- SPEC.md` | one hunk: the §15 row; §8 untouched |

## Page check (real browser engine: the in-app browser pane)

With a saved oily analysis, `/recommendations` showed four cards and four links. Each link's `href` was the Google search for brand, name and `buy` (for example `https://www.google.com/search?q=Minimalist+2%25+Salicylic+Acid+Serum+buy`), with `target="_blank"`, `rel="noopener noreferrer"`, an `aria-label` naming the product, a hidden icon and a 44 px height. One manual run; the link was not clicked, so Google's results page was not opened.
