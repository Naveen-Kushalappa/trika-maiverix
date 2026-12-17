# Developer Scan — Header Z-Index / Light-Mode-Only Fix (As-Built)

Retroactive documentation pass for a bugfix-scope workflow. Both fixes
described here are already implemented, merged to this branch, and manually
verified; this scan records the current, as-built state of the affected areas
for the audit trail. It does not propose new design.

Scope: `app/_components/SiteHeader.tsx`, `app/_components/FaceScanIllustration.tsx`,
`app/globals.css`. The full codebase KB already exists under
`aidlc/spaces/default/codekb/trika-maiverix/` and is current; this scan does
not re-derive it and references it instead for anything outside the above
three files.

Fixing commit on this branch: `974fdb0` — "fix(ui): keep header above hero
badges and lock site to light mode".

## 1. `app/_components/SiteHeader.tsx` — sticky header

The component renders a single `<header>` (lines 10–51): the site logo/brand
link on the left, and the `NAV_LINKS`-driven nav (including the brand-styled
CTA button) on the right, inside a flex container.

Header class list, as-built (line 10):

```
w-full border-b border-surface-border bg-background/80 backdrop-blur-sm sticky top-0 z-20
```

- `sticky top-0` pins the header to the viewport top on scroll.
- `bg-background/80 backdrop-blur-sm` gives it a translucent, blurred
  background so content scrolling underneath is still partly visible.
- `z-20` is the as-built stacking value (raised from the prior `z-10` by the
  fixing commit; see §3 below for the before/after diff).

No `isolate`, `transform`, `opacity`, `filter`, or other stacking-context
property is set on the `<header>` itself — it is a normal in-flow positioned
element whose stacking order among document siblings is governed purely by
its `z-index` relative to other positioned/z-indexed ancestors-or-siblings in
the same stacking context.

## 2. `app/_components/FaceScanIllustration.tsx` — hero illustration badges

This component renders the hero's always-dark face-scan illustration
(independent of the site's light-mode theme — see the file's own header
comment, lines 3–7). It is laid out as a `relative` container (line 10) with
several `absolute`-positioned children: the sample portrait `<Image>`, two
gradient/glow overlay `<div>`s, two pill-shaped status badges, the SVG mesh
overlay, and a hover scan-line sweep.

The two status badges both carry `z-10`:

- Left badge, "SAMPLE · FACE SCAN" (lines 28–31):
  `absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 backdrop-blur-sm`
- Right badge, "AI analysis" (lines 32–34):
  `absolute right-3 top-3 z-10 rounded-full bg-black/40 px-2.5 py-1 backdrop-blur-sm`

These badges are `absolute`, positioned only relative to the illustration's
own `relative` container (line 10) — their `z-index` of `10` places them in
whatever stacking context contains the hero section on the page, which is the
same root/document stacking context the sticky header's `z-index` is compared
against once the header becomes sticky and both elements paint in the same
layer.

## 3. The stacking conflict and its fix

Before the fixing commit, the header and the hero badges both used `z-10`:

```diff
- <header className="... sticky top-0 z-10">
+ <header className="... sticky top-0 z-20">
```

(`app/_components/SiteHeader.tsx`, line 10.)

Why same-value `z-index` produced visibly wrong paint order on scroll: neither
the `<header>` nor the badge `<div>`s establishes an isolating stacking
context of its own (no `isolate`, `transform`, `will-change`, `opacity < 1`,
or `filter` on either element — `backdrop-blur-sm`/`bg-black/40` do not
isolate stacking). With both elements tied at `z-index: 10` inside the same
ancestor stacking context, the CSS stacking rules fall back to **DOM (paint)
order** as the tiebreaker: the later-painted element in document order wins
and renders on top. Because `FaceScanIllustration` (the hero section) sits
later in the DOM than `SiteHeader`, its "AI analysis" badge painted over the
header's nav ("Privacy" link) once the header became sticky and the two
elements visually overlapped during scroll.

The fix raises the header's `z-index` from `z-10` to `z-20`
(`app/_components/SiteHeader.tsx`, line 10), which is strictly greater than
the hero badges' unchanged `z-10`
(`app/_components/FaceScanIllustration.tsx`, lines 28 and 32). The badges
were left untouched — the resolution is one-sided, raising only the header so
it always paints above the hero badges regardless of DOM order, with no
change to the badges' own stacking behavior relative to the rest of the hero
illustration (portrait image, glow overlays, SVG mesh, scan-line sweep).

## 4. `app/globals.css` — `@theme inline` config and the removed dark-mode block

Tailwind v4 is configured directly in this file via `@theme inline` (lines
31–46), not via a `tailwind.config.*` file — per the file's own header
comment (lines 3–8) and the project's Code Style rule in `project.md`
("Tailwind is configured in `app/globals.css` (`@theme inline`), not in a
`tailwind.config` file").

Structure, as-built:

- `:root` (lines 16–29) declares the brand palette as raw CSS custom
  properties — `--background`, `--foreground`, `--brand`, `--brand-dark`,
  `--brand-foreground`, `--brand-soft`, `--muted`, `--sage`, `--accent`,
  `--accent-soft`, `--surface`, `--surface-border` — matching the official
  Daily Face brand guide values documented in the comment block above it
  (lines 10–15): Deep Botanical Teal `#1F4E46` (brand), Warm
  Terracotta/Amber `#D97706` (accent), Soft Sage `#86A397`, Warm Alabaster
  `#FAF9F6` (background), Charcoal Slate `#111827` (text).
- `@theme inline` (lines 31–46) maps each of those custom properties to a
  Tailwind color token (`--color-background`, `--color-brand`,
  `--color-brand-dark`, etc.) plus the two font tokens (`--font-sans`,
  `--font-mono`), which is what makes classes like `bg-brand`,
  `text-brand-foreground`, and `border-surface-border` resolve project-wide.

Before the fixing commit, a `@media (prefers-color-scheme: dark)` block
immediately followed `@theme inline` and re-declared every `:root` custom
property with a dark-mode palette (e.g. `--background: #11211d`,
`--brand: #4fbfa6`, `--surface-border: rgba(255, 255, 255, 0.08)`). The
fixing commit removes that entire block (20 lines replaced by a 3-line
comment, lines 48–51) and replaces it with an explanatory comment:

```
/*
 * Daily Face is light-mode only by design: the brand guide's palette above
 * always applies, whatever the visitor's OS/browser colour-scheme setting.
 */
```

With the override block gone, the `:root` values declared at lines 16–29 are
now the only values ever in effect — the page no longer re-themes itself
based on the visitor's OS/browser `prefers-color-scheme` setting, and the
brand guide's light palette applies unconditionally. Nothing elsewhere in
`globals.css` references `prefers-color-scheme` (the file is 89 lines total:
`:root`, `@theme inline`, this comment, `body`, `::selection`, and the two
`@keyframes` blocks `scan-line` and `scan-mesh` used by
`FaceScanIllustration`'s hover animation).

Confirmed via `grep -r "dark:" app/`: no Tailwind `dark:` variant classes
exist anywhere under `app/` (the only matches for the literal string `dark`
under `app/` are the unrelated `--brand-dark` / `--color-brand-dark` token
names in `globals.css`, lines 20 and 35, which are brand-palette tokens, not
Tailwind dark-mode variants). This confirms removing the
`prefers-color-scheme: dark` override block left no dangling `dark:`-variant
class anywhere in the codebase that would have depended on it; the site's
light-only appearance is governed entirely by the single light-mode `:root`
palette now in effect.

## Commit reference

All three changes above ship in one commit on this branch:

```
974fdb0 fix(ui): keep header above hero badges and lock site to light mode
```

Diff summary: `app/_components/SiteHeader.tsx` (1 line changed, `z-10` →
`z-20`), `app/globals.css` (20 lines removed / 3 lines added, dark-mode
override block replaced by an explanatory comment). No changes were made to
`app/_components/FaceScanIllustration.tsx` in this commit — its badges'
`z-10` is the pre-existing value the header was raised above.
