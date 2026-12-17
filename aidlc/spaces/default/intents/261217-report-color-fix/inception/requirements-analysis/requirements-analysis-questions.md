# Requirements Analysis — Questions

## Q1. [Design] Map severity, not concern type, to color

The existing `SEVERITY_COLOUR` map colors a pill by **severity** (mild/moderate/severe → brand/accent tones), not by concern type. The "Skin analysis" block currently gives each concern type (acne, pores, dark spots, redness, swellness) its own fixed raw color regardless of severity. Should the fix make these pills use the same severity-based brand-token mapping as the rest of the report (so a mild acne pill and a mild pores pill look the same), or should concern types keep visually distinct colors (just remapped onto the brand palette, e.g. via `sage`/`muted`/`brand`/`accent` combinations)?

[Answer]: A

A. Use the same severity-based mapping as `SEVERITY_COLOUR` for every pill in this block (one consistent scheme, simplest and most consistent with the rest of the page)
B. Keep each concern type visually distinct, but remap each to a brand-palette token instead of a raw Tailwind color
X. Other (please specify)

**Mode:** Guide me

## Q2. [Design] Scope of the fix

Should this fix touch only the "Skin analysis" block (lines ~94–158 of `app/report/page.tsx`), or also sweep the rest of the codebase for other raw (non-brand-token) Tailwind colors found during the scan (privacy page, `ContentPage`, upload dropzone greys/zinc)?

[Answer]: B

A. Only the "Skin analysis" block on the report page — the specific bug reported
B. Also fix the other raw-color usages the scan found elsewhere in the codebase
X. Other (please specify)

**Mode:** Guide me
