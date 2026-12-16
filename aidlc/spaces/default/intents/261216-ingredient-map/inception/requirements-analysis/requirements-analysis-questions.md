# Requirements Analysis Questions — Concern-to-ingredient map (B2)

Inputs: the approved intent statement and scope document, the code knowledge base (`codekb/trika-maiverix/`), the team practices, SPEC.md §8–§10, and the team's files ingredient_guide.json and ingredients.json.

## Q1. [Product owner] The approved success checks conflict: which ingredient IDs count as canonical?

The scope says every ID must exist in ingredient_guide.json, and that the concrete avoid lists come from ingredients.json. But most concrete avoid ingredients in ingredients.json are not in the guide's 34 IDs: coconut oil, isopropyl myristate, mineral oil, petrolatum, shea butter, sodium lauryl sulfate (SLS), denatured/SD alcohol, essential oils. The guide only has broad entries such as `heavy_occlusives` and `fragrance`.

A. Canonical list = the guide's 34 IDs plus new snake_case IDs for those avoid-only ingredients, each marked as added by B2; the check becomes "every ID is in the module's canonical list (guide IDs plus the listed additions)"
B. Only the guide's 34 IDs; map each concrete avoid name onto the nearest guide ID (for example coconut oil and shea butter to `heavy_occlusives`)
C. Ask the guide's owners to add the missing IDs before B2 uses them
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q2. [Product owner] How should each SPEC §8 concern map to the team's concern rows?

ingredients.json has 7 rows that do not match the 9 §8 concerns one-to-one, and it has no row for dark circles.

Proposed mapping:
- `acne` ← ingredients.json `acne`
- `dark_spots` and `pigmentation` ← `dark_spots`
- `oiliness` and `enlarged_pores` ← `oily_pores`
- `dryness` ← `dryness`
- `fine_lines` ← `fine_lines`
- `redness` ← `redness_sensitive`
- `dark_circles` ← SPEC §9 (caffeine, vitamin C)
- `dullness_texture` is not a §8 concern and is not used

A. Use the proposed mapping
B. The proposed mapping, plus for `pigmentation` also add the guide's ingredients rated highly for pigmentation (for example kojic acid, tranexamic acid)
C. Build the look-for lists from ingredient_guide.json's "highly recommended for" ratings instead, and take only the avoid lists from ingredients.json
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q3. [Product owner] Should prescription or restricted ingredients be left out of the look-for lists?

SPEC §9 marks adapalene as prescription-strength and says prescription items are excluded from the catalogue. ingredient_guide.json says hydroquinone is not for unsupervised use.

A. Leave adapalene and hydroquinone out of every look-for list
B. Keep adapalene; leave hydroquinone out
C. Keep both
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q4. [Product owner] What happens when an ingredient is both helpful and to be avoided for the same user?

Example: benzoyl peroxide is a look-for ingredient for acne but an avoid ingredient for redness. A user with both concerns would get it on both lists.

A. Avoid wins: the look-for list for a user never contains anything on that user's avoid list
B. Keep it on both lists; the matching functions (B3) drop the products anyway because of the avoid list
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q5. [Developer] Where should the type for the nine SPEC §8 concerns live?

No such type exists in code yet; the contract task (A1, lib/contract.ts) that should define it is in progress.

A. Define it in lib/ingredientMap.ts now; A1's contract can re-export or replace it later
B. Wait for A1 and import it from lib/contract.ts
C. Create lib/contract.ts now with only the §8 value types, agreed with Naveen
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q6. [Developer] What do `lookFor()` and `avoid()` take as input?

A. Lists of concern names, for example `['acne', 'redness']`
B. The §8 concern objects, for example `{ type: 'acne', severity: 'mild', zones: [...] }`
C. Either form
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q7. [Developer] What does the name-to-ID lookup do with a name it does not recognise?

A. Returns nothing (`undefined`); the caller decides what to do
B. Throws an error that names the unrecognised input
C. Returns a best-guess snake_case version of the name
D. Not yet defined
X. Other (please specify)

[Answer]: C

## Q8. [Developer] How loosely should names match?

A. Ignore letter case, extra spaces, punctuation and bracketed notes, and match against an explicit synonym list ("Salicylic Acid (BHA)", "salicylic acid" and "BHA" all match `salicylic_acid`)
B. Exact text match only, against the listed synonyms
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q9. [Product owner] Some avoid entries have no near guide ID. What should they become?

With guide IDs only (Q1), coconut oil, mineral oil, petrolatum, shea butter and isopropyl myristate map to `heavy_occlusives`, and essential oils map to `fragrance`. But sodium lauryl sulfate, denatured/SD alcohol ("alcohol-heavy formulas" in SPEC §9) and physical scrubs have no guide ID at all, so the dryness avoid list would lose its "alcohol-heavy" entry, and the success check "every vague avoid entry becomes a non-empty list" would fail for it.

A. Take each concern's avoid list from the guide's own "should not be recommended for" ratings (dryness ← `very_dry_skin`, redness ← `sensitive_skin`/`rosacea`, acne ← `acne_prone_skin`, oiliness and enlarged pores ← `oily_skin`), plus the mapped ingredients.json entries; drop entries with no guide ID
B. Drop entries with no guide ID; accept that "alcohol-heavy formulas" has no concrete ID and relax that success check for it
C. Allow these few as named exceptions outside the guide (`sodium_lauryl_sulfate`, `denatured_alcohol`)
D. Not yet defined
X. Other (please specify)

[Answer]: A

## Q10. [Developer] A best guess may not be a real canonical ID. How should the caller tell?

Q7 chose a best-guess snake_case result for unrecognised names, but Q1 says only the guide's 34 IDs are canonical. "Coconut Oil" would come back as `coconut_oil`, which no product or list uses, so a typo or unknown ingredient could slip through the avoid check unnoticed.

A. The lookup returns the ID plus a flag saying whether it is a known canonical ID (for example `{ id: 'coconut_oil', known: false }`)
B. The lookup returns a plain string; a separate `isIngredientId()` check tells known IDs apart
C. Change Q7 to returning nothing (`undefined`) for unknown names
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Consolidated Summary Confirmation

Does this all look correct before I generate the artifact?

- Canonical IDs: only the 34 IDs in ingredient_guide.json; concrete avoid names from ingredients.json map onto the nearest guide ID (coconut oil, mineral oil, petrolatum, shea butter, isopropyl myristate → `heavy_occlusives`; essential oils and fragrance/parfum → `fragrance`) (Q1)
- Concern mapping: acne ← acne; dark_spots and pigmentation ← dark_spots, with pigmentation also getting the guide's high-rated pigmentation ingredients; oiliness and enlarged_pores ← oily_pores; dryness ← dryness; fine_lines ← fine_lines; redness ← redness_sensitive; dark_circles ← SPEC §9 (caffeine, vitamin C) (Q2)
- Avoid lists also take the guide's "should not be recommended for" ratings: dryness ← very_dry_skin, redness ← sensitive_skin and rosacea, acne ← acne_prone_skin, oiliness and enlarged_pores ← oily_skin; entries with no guide ID (SLS, denatured alcohol, scrubs) are dropped (Q9)
- Adapalene and hydroquinone are left out of every look-for list (Q3)
- Avoid wins: a user's look-for list never contains anything on that user's avoid list (Q4)
- The type for the nine §8 concerns is defined in lib/ingredientMap.ts for now (Q5)
- `lookFor()` and `avoid()` take lists of concern names (Q6)
- Name lookup: ignores case, spaces, punctuation and bracketed notes, and matches an explicit synonym list (display names, INCI names, alternative spellings) (Q8); an unknown name returns a best-guess snake_case string (Q7), and a separate `isIngredientId()` tells canonical IDs apart (Q10)

- Looks correct
- Request changes

[Answer]: Looks correct
