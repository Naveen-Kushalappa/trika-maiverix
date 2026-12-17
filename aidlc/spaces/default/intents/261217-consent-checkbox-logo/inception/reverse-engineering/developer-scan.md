## Sources

- [desc] bugfix: on the /consent page (app/consent/page.tsx), the three new consent checkboxes (consent-checkbox-age, consent-checkbox-own-photo, consent-checkbox-process) render with the browser's native default accent color (blue) instead of the brand teal used elsewhere in the app (e.g. the checkmark circles on the same page, and the two checkboxes on app/report/page.tsx which already use `accent-brand`). Fix: add the `accent-brand` Tailwind utility class to these three `<input type="checkbox">` elements, matching the existing pattern in app/report/page.tsx. Also: the header logo (app/_components/SiteHeader.tsx, `<Image src="/logo-navbar.png" ... className="h-8 w-auto" />`) should be made larger (bigger than h-8) while keeping aspect ratio and header layout intact.

## Findings

- `app/consent/page.tsx` lines 79-106: three `<input type="checkbox">` elements each carry `className="mt-0.5 h-5 w-5 shrink-0"` with no `accent-*` utility, so they render the browser/OS default checkbox accent color (blue in the reported screenshot) instead of the brand teal.
- `app/report/page.tsx` lines 249 and 282: two existing checkboxes already use `className="h-5 w-5 accent-brand"` — this is the established, working pattern for a brand-colored native checkbox in this codebase.
- `app/globals.css`: `--color-brand: var(--brand)` (`#1f4e46`, Deep Botanical Teal) is defined under `@theme inline`, so Tailwind v4 generates the `accent-brand` utility (CSS `accent-color: var(--color-brand)`) automatically — no new token or config needed.
- `app/_components/SiteHeader.tsx` line 18-25: logo `<Image>` uses `className="h-8 w-auto"` (32px tall). `width={760} height={220}` intrinsic size preserves aspect ratio under `h-* w-auto`.

## Assumptions & Open Questions

None.
