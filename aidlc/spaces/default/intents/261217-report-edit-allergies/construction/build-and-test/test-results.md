# Test results — Allergies and edit on the report page

Run on 2026-12-17, branch `feat/report-edit-allergies`, after `origin/main` was merged into it, from the workspace root. Each distinct command was run once. The stage-level `unit-test-instructions.md` command is a subset of `npm test`, so it was not run again; the developer ran it before and after the implementation (Red: 45 pass, 6 fail; Green: 75 pass, 0 fail).

## Commands

| Command | Exit | Result |
|---|---|---|
| `npm test` | 0 | tests 343, pass 343, fail 0, cancelled 0, skipped 0 |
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

With a saved oily analysis (acne, redness): the panel changed the skin type to dry, removed acne and flagged fragrance, retinol and niacinamide with quick successive clicks; the report showed "dry (edited by you)", the three allergy pills and no acne row, and the edit button is 44 px high. The recommendations page then showed dry-skin products, none containing retinol or niacinamide. One manual run, not an automated test.

Clearing on a new analysis: with `df_edits` saved and consent given, the sample photo was uploaded through `/upload`; the page went to `/report` with `df_analysis` stored and `df_edits` null.
