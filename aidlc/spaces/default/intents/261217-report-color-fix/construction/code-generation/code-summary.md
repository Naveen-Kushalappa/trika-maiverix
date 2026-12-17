# Code Summary — Report color-token fix

## Files modified

- `app/report/page.tsx` — "Skin analysis" section header, 6 row labels, skin-color
  swatch, and the 4 severity pills (acne, pores, dark spots, redness, swellness)
  replaced raw Tailwind colors with brand tokens.
- `app/_components/ContentPage.tsx` — headings, intro, and body paragraph text
  colors replaced with brand tokens.
- `app/_components/Copyright.tsx` — footer copyright text color replaced.
- `app/_components/SiteFooter.tsx` — footer top border color replaced.
- `app/_components/SiteHeader.tsx` — header bottom border color replaced.
- `app/privacy/page.tsx` — intro paragraph and consent link text/focus colors
  replaced.
- `app/upload/page.tsx` — dropzone border/background colors replaced.

## File created

- `__tests__/brand-colors.test.ts` — 8 `node:test` static source-text
  regression tests (test-after, per this unit's ordering rule).

## Key implementation decisions

- Labels/text: `text-zinc-400 dark:text-zinc-500` and
  `text-zinc-600 dark:text-zinc-400` → `text-muted` (the project's existing
  secondary-text token; one token replaces both the light and dark raw
  variants, since the token itself already adapts for dark mode via
  `app/globals.css`'s `@theme inline` block).
- Headings: `text-black dark:text-zinc-50` → `text-foreground` (primary text
  token).
- Body paragraphs: `text-zinc-700 dark:text-zinc-300` → `text-foreground/80`
  (closest existing secondary-but-stronger-than-muted pattern, per the plan).
- Borders: `border-zinc-200 dark:border-zinc-800` /
  `border-zinc-200 ... dark:border-zinc-700` → `border-surface-border`.
- Backgrounds: `bg-zinc-50 dark:bg-zinc-900` → `bg-surface`.
- Skin-color swatch: `bg-zinc-50 border-zinc-200 text-zinc-600 dark:text-zinc-400`
  → `bg-surface border-surface-border text-muted`.
- Severity pills (acne, pores, dark spots, redness, swellness): each raw
  `bg-red-100`/`bg-yellow-100`/`bg-gray-100`/`bg-purple-100` block replaced by
  the existing `SEVERITY_COLOUR[severity]` lookup (already used for the
  `concerns` section in the same file) via a template-literal className, so
  mild/moderate/severe always resolve to the same
  `bg-brand-soft text-brand` / `bg-accent-soft text-accent` /
  `bg-accent-soft text-accent border border-accent/40` classes used
  elsewhere — no new class strings invented. JSX structure, conditional
  rendering (`{x.present && (...)}`), and all data logic (severity text,
  zone labels) were left unchanged; only `className` values changed.
- `app/_components/FaceScanIllustration.tsx`'s `bg-black/40` was left
  untouched, as directed (photo scrim overlay, not a semantic color) — it is
  not one of the 7 files this plan names.

## Test coverage summary

`__tests__/brand-colors.test.ts` — 8 tests, all static source-text assertions
(`node:fs/promises` `readFile` + `node:assert/strict`), no React/DOM:

1. `app/report/page.tsx` has none of `red-100`, `yellow-100`, `gray-100`,
   `purple-100`, `zinc-`.
2. `app/_components/ContentPage.tsx` has no `zinc-` or `text-black`.
3. `app/_components/Copyright.tsx` has no `zinc-`.
4. `app/_components/SiteFooter.tsx` has no `zinc-`.
5. `app/_components/SiteHeader.tsx` has no `zinc-`.
6. `app/privacy/page.tsx` has no `zinc-`.
7. `app/upload/page.tsx` has no `zinc-`.
8. `app/report/page.tsx` still contains `bg-brand-soft` and `bg-accent-soft`
   (positive check that the severity-token mapping was actually applied).

Test run results:
- Unit-scoped command (`node --experimental-transform-types --test
  '__tests__/brand-colors.test.ts'`): **8/8 pass**.
- Full suite (`node --experimental-transform-types --test
  '__tests__/**/*.test.ts'`): **113/113 pass** (existing suite unaffected,
  per the bugfix scope floor).

## Lint

`eslint` run against the 7 touched files plus the new test file. The new test
file and all `className`-only edits are clean. One pre-existing error
(`app/report/page.tsx:57`, `react-hooks/set-state-in-effect`) and three
pre-existing warnings (`app/upload/page.tsx:81,83,85`, unused eslint-disable
directives) were confirmed present on the unchanged tree via `git stash`
before this fix — they are unrelated to this plan's `className`-only changes
and are out of this plan's scope.

## Deviations from the plan

None.

## Tests written but not run

None — all 8 new tests were run, alongside the full existing 113-test suite.
