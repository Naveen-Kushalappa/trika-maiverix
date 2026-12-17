# Code Summary — Allergies and edit on the report page

## Files

- Created `lib/userEdits.ts`: the closed allergy list (15 ingredients), `EDITS_KEY` (`df_edits`), `readEdits` (anything unreadable means no edits), `cleanAllergies`, `hasEdits` and `applyEdits` (a copy of the analysis with the chosen skin type and without the removed concerns). Pure, no React or Next imports.
- Created `__tests__/userEdits.test.ts`.
- Modified `lib/recommend.ts`: `candidates` takes an optional fourth `allergies` argument that is merged into the avoided set, so a flagged ingredient (and, for fragrance, any product not marked fragrance-free) is never a candidate, in every budget tier.
- Modified `lib/recommendInput.ts`: returns a cleaned `allergies` list (unknown values dropped, absent gives an empty list). Still a server module; it imports only the pure `userEdits.ts`.
- Modified `lib/recommendService.ts`: passes the allergies to `candidates` and into the cache key; they are not in the prompt.
- Modified `lib/recommendClient.ts`: sends `allergies` only when some are given.
- Modified `app/report/page.tsx`: the "Edit details and allergies" button and panel (only with an AI result), the edited view of the report, saving to `df_edits`.
- Modified `app/recommendations/page.tsx`: reads the edits, applies them, sends the allergies, asks again when they change.
- Modified `app/upload/page.tsx`: removes `df_edits` when a new analysis is stored.
- Modified the tests `recommend`, `recommendInput`, `recommendClient` and `recommendService` with allergy cases (about 14 in total with the new file).
- Modified `SPEC.md`: one §15 row. §8 untouched.

## Decisions

- A closed list of 15 allergens, not free text, so nothing typed by the user reaches the matching code or a prompt. The list is an assumption the owner can change.
- `allergies` is a new optional top-level field of the recommend request; the §8 analysis and the response shape are unchanged.
- The dermatologist banner on the recommendations page keeps reading the original analysis, so removing a severe concern cannot hide it.
- Quick successive clicks in the panel use functional state updates, so no change is lost.

## Red run (before the implementation existed)

```
not ok 1 - __tests__/recommend.test.ts            (ERR_MODULE_NOT_FOUND lib/userEdits.ts)
not ok 5 - __tests__/userEdits.test.ts            (ERR_MODULE_NOT_FOUND lib/userEdits.ts)
not ok 4 - the request carries allergies only when some are given
not ok 9 - allergies: known ids are kept once in list order, unknown values are dropped, absent gives an empty list
not ok 34 - allergies: a flagged ingredient is never in an answer, and the picks match B3 with the same allergies
not ok 35 - allergies: different allergies never share a cache entry, equal ones do
# tests 51  # pass 45  # fail 6
```

After the implementation the same five files gave 75 pass, 0 fail.

## Results

`npm test` 340 of 340 pass; `npm run lint` 0 errors (12 warnings that already existed); `npm run build` and `npx tsc --noEmit` clean; no provider key name or host in `.next/static`.

By hand in the in-app browser with a saved oily analysis (acne and redness): the panel changed the skin type to dry, removed acne and flagged fragrance, retinol and niacinamide in quick succession; the report showed "dry (edited by you)", the three pills and no acne row; the recommendations page then showed dry-skin products, none with retinol or niacinamide.

## Tests written but not executed in this stage

None. The two pages have no automated tests (team practice) and were checked by hand.

## Deviations from the plan

- The developer appended the allergy tests to `__tests__/recommend.test.ts` with a shell heredoc instead of the edit tool; the content is as planned.
- The plan's "end-to-end allergy case through the route logic" is the first new case in `recommendService.test.ts`; the "every skin type and budget tier" check is in `recommend.test.ts`.
