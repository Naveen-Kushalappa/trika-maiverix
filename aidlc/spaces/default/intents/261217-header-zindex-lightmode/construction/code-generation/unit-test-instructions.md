# Unit Test Instructions — Header z-index fix & light-mode lock

Bugfix scope: targeted regression for the specific bug, existing suite stays green. Add one regression test file.

**New file:** `__tests__/headerZindexLightMode.test.ts`

- Read `app/_components/SiteHeader.tsx` as text; assert it contains `z-20` and does not contain `z-10` on the header element (regression for FR1 — guards against the z-index tie regressing).
- Read `app/globals.css` as text; assert it does not contain `prefers-color-scheme: dark` (regression for FR2/NFR1 — guards against the dark-mode override being reintroduced).

Run: `node --experimental-transform-types --test '__tests__/**/*.test.ts'` — expect the new test(s) to pass and the full existing suite to remain green (allowing the 2 pre-existing, unrelated failures already present in the suite before this intent).
