## Sources

- [desc] bugfix request: Skin analysis section rows look misaligned on the report page.
- [memory:M1] `developer-scan.md`: `items-center` on row/pill flex containers centers the label against a pill that can wrap to 2 lines, producing inconsistent vertical alignment across rows.

## Requirements

**FR1**: Each Skin analysis row (skin color, and every concern row with a found/none-detected value) MUST vertically align its label with the top of its value, instead of centering the label against the value's full height — regardless of whether the value wraps to one or more lines.
- Pass/fail: in `app/report/page.tsx`, the two row containers in the `data-testid="skin-analysis"` section — the skin-color row (line 330) and each concern row (line 340) — use `items-start` (not `items-center`). Out of scope: the severity pill's own internal flex container (line 343, badge vs. zone text) is left as `items-center` and is not touched by this fix.

**FR2**: The change MUST be purely visual (CSS alignment classes only) — no change to the data shown, the severity-color mapping, or the zone-label text.
- Pass/fail: `SEVERITY_COLOUR`, `zoneLabel`, and all row content/text remain unchanged; only `items-center` → `items-start` class changes in the skin-analysis section.

**NFR1**: No other page or section is touched.
- Pass/fail: `git diff` touches only `app/report/page.tsx` (plus a new test file).

## Assumptions & Open Questions

None.
