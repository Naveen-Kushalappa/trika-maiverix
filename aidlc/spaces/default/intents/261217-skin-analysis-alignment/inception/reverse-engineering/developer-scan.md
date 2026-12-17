## Sources

- [desc] bugfix: on the report page (app/report/page.tsx), the "Skin analysis" section rows (Acne, Pores, Dark spots, Redness, Swellness) look visually misaligned, per a user screenshot. Each row is `<div className="flex items-center justify-between space-x-3">` with a label `<p>` on the left and, for a "found" concern, a severity pill `<div className="flex items-center gap-2 rounded-lg px-3 py-2 ...">` on the right whose zone-list text can wrap to two lines (e.g. "Severe forehead, left cheek, right cheek, under eyes"). Because the row uses `items-center`, a row whose pill wraps to 2 lines ends up with its label vertically centered against the full 2-line block, instead of aligned with the top of the pill, so the left-column labels (Acne, Redness in the screenshot) sit at an inconsistent vertical position compared to single-line rows (Pores, Dark spots, Swellness). Fix: change each row's outer flex alignment from `items-center` to `items-start` so the label now visually aligns at the top of the row instead of floating centered against the whole wrapped block, giving a consistent top-aligned rhythm across all rows regardless of how many lines a pill wraps to.

## Findings

- `app/report/page.tsx` line 330: skin-color row `<div className="flex items-center justify-between space-x-3">` (label vs. single-line value box) — single-line, not affected by wrapping, but changed too for visual consistency with the rest of the section.
- `app/report/page.tsx` line 340: each concern row `<div key={row.key} className="flex items-center justify-between space-x-3">` (label vs. either a severity pill, line 343, or "None detected" text, line 348) — this is the row whose `items-center` causes the reported misalignment when the pill (line 343) wraps to 2 lines.
- `app/report/page.tsx` line 343: the severity pill itself, `<div className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${SEVERITY_COLOUR[row.state.severity]}`}>`, containing the severity badge (`<span className="font-medium capitalize">`) and the zone list (`zoneLabel(row.state.zones)`), side by side; when the zone-list text is long it wraps within its own flex-item box, and the pill's `items-center` currently centers the severity badge against the (now 2-line) zone text.
- This is the only occurrence of this row pattern in the codebase (`data-testid="skin-analysis"` section); the similarly-styled "Concerns" section pills (lines 371-373) use a single-line `<span>` badge with no wrapping zone text inside the same element, so they are not affected and are out of scope.
- `__tests__/pages.test.ts` and other existing tests do not assert on these specific className strings, so no existing test will need updating beyond the new regression test for this fix.

## Assumptions & Open Questions

None.
