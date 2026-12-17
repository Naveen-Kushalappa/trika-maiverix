# Requirements — Report color-token fix

## Intent analysis

The team's brand palette (`app/globals.css` `@theme inline`: `brand`, `brand-dark`,
`brand-foreground`, `brand-soft`, `muted`, `sage`, `accent`, `accent-soft`,
`surface`, `surface-border`) is the only set of colors the project's own
`project.md` Code Style rule permits in UI (`NEVER introduce another accent
colour without asking`). Several places in the live app bypass that palette
with raw Tailwind color classes. The goal is visual and code consistency: every
pill, text color, and border in the app should read from the same named token
set, so the UI never clashes with the brand guide and a future palette change
(swap `accent` for a different hue, say) only has to touch `globals.css`.

## Functional requirements

### FR1. Report page "Skin analysis" pills use brand tokens

- **FR1.1**: In `app/report/page.tsx`, the six elements of the "Skin
  analysis" section (skin color, acne, pores, dark spots, redness, swellness —
  lines ~94–158) MUST use the project's brand-palette tokens instead of raw
  Tailwind colors: the status pills' `red-100/700/900`, `yellow-100/700/900`,
  `gray-100/700/900`, `purple-100/700/300`; the `zinc-50/200/600` skin-color
  swatch; and the section header and all six row labels' raw
  `text-zinc-400 dark:text-zinc-500` (lines 97, 101, 109, 120, 130, 140, 150),
  which MUST become `text-muted`.
- **FR1.2**: The severity text each pill already shows (`mild` / `moderate` /
  `severe`) MUST be colored by the same severity-based mapping the page's
  `SEVERITY_COLOUR` map already uses for the `concerns` section below it
  (`bg-brand-soft text-brand` for mild, `bg-accent-soft text-accent` for
  moderate, `bg-accent-soft text-accent border border-accent/40` for severe) —
  not a separate color per concern type. This makes every severity pill on the
  report page look the same regardless of which concern it is on.
- **FR1.3**: The "Skin color" swatch (the one pill with no severity) MUST use
  a neutral brand token (`surface`/`surface-border`/`muted`) instead of the raw
  `zinc-50`/`zinc-200`/`zinc-600` classes, since it carries no severity meaning.

### FR2. Sweep other raw-color usages found during the code scan

The reverse-engineering scan found raw (non-brand-token) Tailwind colors
outside the report page as well. Per the team's decision (Q2), this fix also
brings these onto the brand token set:

- **FR2.1**: `app/_components/ContentPage.tsx`, `app/_components/Copyright.tsx`,
  `app/_components/SiteFooter.tsx`, `app/_components/SiteHeader.tsx`, and
  `app/privacy/page.tsx` use raw `zinc-*`/`text-black` classes for body text,
  headings, and borders (`text-zinc-600`, `text-zinc-700`, `text-zinc-900`,
  `text-black`, `border-zinc-200`, `border-zinc-800`, etc.). These MUST be
  replaced with the project's existing semantic tokens for the same role:
  `text-foreground` for primary headings/text that was `text-black`/
  `dark:text-zinc-50`, `text-muted` for secondary body text that was
  `text-zinc-600/700`, and `border-surface-border` for the `zinc-200`/
  `zinc-800` dividers in the header and footer.
- **FR2.2**: `app/upload/page.tsx`'s photo-upload dropzone border/background
  (`border-zinc-200 bg-zinc-50 ... dark:border-zinc-700 dark:bg-zinc-900`)
  MUST use `border-surface-border bg-surface` (or an equally appropriate
  existing token) instead.
- **FR2.3**: No new color value is introduced anywhere in this fix. Every
  replacement MUST be an existing token already defined in `app/globals.css`'s
  `@theme inline` block.

## Non-functional requirements

- **NFR1 (Visual regression)**: After the fix, every affected page (report,
  privacy, about/FAQ/terms/disclaimer via `ContentPage`, the site header and
  footer, and the upload page) MUST render with no visible layout shift —
  only color values change, not spacing, sizing, or structure.
- **NFR2 (Dark mode)**: Every replaced class MUST keep working correctly in
  dark mode exactly as the brand tokens already do (they flip automatically
  via the `@media (prefers-color-scheme: dark)` block in `globals.css` — no
  new `dark:` variant classes should be needed for the replaced colors).
- **NFR3 (No regression to existing behavior)**: The report page's existing
  conditional rendering (pills only show when `present: true`; severity text
  and zone labels) MUST be unchanged — only the `className` color values
  change, not the JSX structure or data logic.

## Constraints

- Tailwind v4 utility classes only; no CSS modules, styled-components, or
  inline `style`, per `project.md` Code Style.
- Every color used must already exist as a named token in `app/globals.css`;
  no new hex value or new `@theme inline` entry is part of this fix.
- This is a `bugfix`-scope, Minimal-depth change: no new features, no new
  components, no refactor of the report page's data model.

## Assumptions

- The "Skin analysis" block's underlying data model (`SkinAnalysis` type and
  its `present`/`severity`/`zones` shape) is correct and unchanged by this fix
  — only its rendered colors change. *(Rationale: the bug report and both Q&A
  answers are about color classes, not data shape.)*
- `text-foreground`, `text-muted`, `border-surface-border`, and `bg-surface`
  are the correct existing-token substitutes for the flagged raw colors, since
  they are the tokens the rest of the already-brand-compliant codebase (e.g.
  the `concerns` and disclaimer sections of the same report page) uses for the
  same visual role (primary text, secondary text, card border, card
  background). *(Rationale: matches established usage elsewhere in the
  codebase per the reverse-engineering scan's code-structure.md.)*

## Out of scope

- `app/_components/FaceScanIllustration.tsx`'s `bg-black/40` badge scrims
  (the "SAMPLE · FACE SCAN" / "AI analysis" overlay labels on the hero photo,
  lines 28 and 32) are a translucent darkening overlay for text legibility
  over an image, not a semantic status/accent color, so they are intentionally
  excluded from FR2 rather than silently missed.
- Any other raw color usage that is not a text, border, or background utility
  class reachable from the six files named in FR1/FR2 and above.
- The missing `/api/recommend` route and the `sessionStorage` `JSON.parse`
  calls with no try/catch, both flagged by the reverse-engineering scan as
  separate, unrelated issues — out of scope for this color-token bugfix.
- Any new design system work (e.g. adding new named tokens, changing what the
  brand palette itself contains) — this fix only replaces raw colors with
  tokens that already exist.

## Open questions

None — both clarifying questions were answered (Q1: same severity-based
mapping for every pill; Q2: sweep the other raw-color usages found by the
scan too).
