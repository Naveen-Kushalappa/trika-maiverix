New file `__tests__/skinAnalysisAlignment.test.ts`:
- Assert both row containers (skin-color row, concern row) in the skin-analysis section of `app/report/page.tsx` use `items-start` rather than `items-center`.
- Assert the pill's own internal container (line 343) is left untouched (`items-center`), confirming the fix stays in scope.
Run: `node --experimental-transform-types --test '__tests__/**/*.test.ts'` (full suite must stay green).
