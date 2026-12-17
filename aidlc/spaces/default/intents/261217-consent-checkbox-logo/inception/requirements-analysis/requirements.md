## Sources

- [desc] Fix the consent-page checkbox color (currently browser-default blue, should be brand teal matching the checkmarks above and the pattern already used on the report page) and make the header logo larger.

## Requirements

- **FR1** [desc]: The three checkboxes on `/consent` (`consent-checkbox-age`, `consent-checkbox-own-photo`, `consent-checkbox-process`) must render in the brand teal color (`accent-brand`), matching the checkmark icons above them on the same page and the existing checkbox pattern in `app/report/page.tsx`, instead of the browser's default blue.
  - Pass/fail: each of the three `<input type="checkbox">` elements in `app/consent/page.tsx` carries the `accent-brand` class.
- **FR2** [desc]: The header logo (`app/_components/SiteHeader.tsx`) must display larger than its current `h-8` (32px) height, while preserving its aspect ratio (no stretching) and without breaking the header's layout (nav links and "Get started" button stay aligned, no overlap, no header height overflow).
  - Pass/fail: the logo `<Image>`'s height utility class is increased (e.g. to `h-10` or `h-12`), `w-auto` is kept so aspect ratio is preserved, and the header renders correctly at both mobile and desktop widths with no visual overlap or clipping.
- **NFR1** [desc]: No other page's styling, no brand palette token, and no other checkbox/logo usage elsewhere in the app is changed by this fix.

## Assumptions & Open Questions

None.
