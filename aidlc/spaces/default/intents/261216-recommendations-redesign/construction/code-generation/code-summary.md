# Code Summary: Recommendations Page Redesign (US-6)

## Files created

- `app/_components/ProductImage.tsx`: the product's photo when there is one, otherwise a drawing for its step (pump bottle, dropper bottle, jar, tube).
- `__tests__/recommendationsPage.test.ts` (2 tests).

## Files modified

- `lib/recommendations.ts`: a step `number` on each section, and `productImageSrc`, which decides photo or drawing.
- `app/_components/ProductCard.tsx`: wide row with the picture on the left; on phones a small picture beside the name.
- `app/_components/BudgetSelector.tsx`: four options in one line from 640px, two by two below.
- `app/recommendations/page.tsx`: markup only. Link back to the report, introduction line, numbered steps, amber banner and error box. State and effects are unchanged.
- `__tests__/recommendations.test.ts` (3 new tests).
- `SPEC.md`: US-6 AC5, section 9 (`image_url`), one line in section 15.
- `README.md` and `aidlc/spaces/default/memory/project.md`: brand colour is teal with an amber accent, not black.
- `.claude/launch.json` (new): lets the Claude app start this project's dev server for browser checks, on port 3123.

## Key decisions

- A photo is used only when `image_url` is a path inside the app, with no spaces or `?`. `next/image` throws on other values, which would take the page down.
- To add a real photo: put the file in `public/products/` and set that product's `image_url`, for example `/products/c003.webp`. No code change.
- A failed photo is remembered by its path, so the next product's photo still loads.
- Amber is kept for warnings; the price-band label has a neutral outline.

## Test coverage

- 5 new tests. Full suite 124 of 124 pass with `node scripts/run-tests.mjs` (119 before).
- `npm run lint`: 0 errors, 12 warnings, the same as before this work. `npx tsc --noEmit`: clean. `npm run build`: passes.
- Lowest computed text contrast: 6.10:1 in light mode, 5.16:1 in dark mode (the target is 4.5:1).
- Seen in the running app: 1280px light and 320px dark, no sideways scroll at 320px, no console errors at 1280px.

## Tests written but not executed

- None. Still to check in the running app during Build and Test: switching budgets, keyboard use, "Try again", and a photo that loads or fails.

## Deviations from the plan

- The photo rule also rejects spaces and `?`, which the plan did not name.
- `ProductImage` stores the failed path instead of being keyed by path; the effect is the same.
- `.claude/launch.json` was not in the plan.

## Existing behaviour left alone

- Ingredient names such as "Ceramide Np" and "Zinc Pca" show with the wrong capitals, because the page capitalises the stored codes.
- The "Daily Face" logo in the shared header is hard to read in dark mode.
