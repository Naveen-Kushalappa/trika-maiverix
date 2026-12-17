# Requirements — Header z-index fix & light-mode lock

## Sources

- [desc] Initial description: the sticky header's "Privacy" nav link was painted over by the hero's "AI analysis" badge on scroll (z-index collision), and the site should stay light-mode only regardless of the visitor's OS/browser colour-scheme setting.
- [memory:reverse-engineering] `aidlc/spaces/default/intents/261217-header-zindex-lightmode/inception/reverse-engineering/developer-scan.md` — as-built scan of `SiteHeader.tsx`, `FaceScanIllustration.tsx`, and `globals.css`.

## Requirements

- **FR1** — The sticky site header (`app/_components/SiteHeader.tsx`) must always render above the hero illustration's status badges (`app/_components/FaceScanIllustration.tsx`) when both are visible during scroll, so nav links (e.g. "Privacy") stay clickable and unobscured. [desc]
  - Pass/fail: scrolling the home page so the hero and header overlap, the header's nav links are not visually covered by either hero badge.
- **FR2** — The site must render with the brand's light-mode palette at all times, independent of the visitor's OS/browser `prefers-color-scheme` setting. [desc]
  - Pass/fail: with the browser/OS colour scheme emulated as `dark`, the rendered page still uses the light brand palette (background, foreground, brand colours unchanged from the default light values).
- **NFR1** — The fix must not introduce any new Tailwind dark-mode (`dark:`) variant classes, since none exist in the codebase and none are needed once the override is removed. [memory:reverse-engineering]
  - Pass/fail: `grep -r "dark:" app/` finds no real dark-variant class usage (brand-token names containing the substring "dark", e.g. `--brand-dark`, are excluded).

## Assumptions & Open Questions

None.
