# Requirements — Allergies and edit on the report page

## Sources

- [desc] Initial description: let the user flag allergies on the report page and edit what was flagged (above all the skin type) before it goes to the AI for product recommendations.
- [scope] Workflow-selected scope: express.
- SPEC.md §6 US-5 (report) and US-6 (AC4: no product with an ingredient on the user's avoid list), §8 (the frozen analysis contract), §10 and §11 (matching and the recommend route).
- The report page, the recommendations page, `lib/recommend.ts` (`candidates`), `lib/recommendInput.ts` and `lib/recommendService.ts` as they are on `main` (the code knowledge base).
- Project rules: code selects products and the model only writes explanations; never change SPEC §8; photos and personal data are not stored; keys server-only; no analytics; no new dependency.
- [assumption] The ingredient list the user chooses allergies from is a fixed list of the ingredients the catalogue actually uses (below), not free text.

## Intent Analysis

A skin type read from one photo can be wrong (sweat, a just-washed face), and a user may be allergic to an ingredient the model cannot see. The report page gets an "Edit details and allergies" panel. The user can pick a different skin type, untick concerns that look wrong, and tick ingredients they are allergic to. These edits are applied before products are matched, so a flagged ingredient never appears in a recommendation, and the edited skin type and concerns drive the matching instead of the model's guess.

Type: new feature across the report page, the recommendations page, the recommend route and one pure module. Complexity: standard. Depth: Minimal (express plan).

## Functional Requirements

### FR1 The edit panel on the report page

- **FR1.1** When the report has an AI result, an "Edit details and allergies" button opens an edit panel on the same page. Without an AI result there is no button, because products are matched from the AI result only.
- **FR1.2** The panel lets the user choose a skin type from oily, dry, combination and normal, and shows the one found from the photo. A short note says one photo can mislead, for example after sweating or washing the face.
- **FR1.3** The panel lists each concern type found, ticked, and the user can untick one to say it is wrong.
- **FR1.4** The panel lists these allergy options as checkboxes: fragrance or perfume, salicylic acid, benzoyl peroxide, retinol, vitamin C, niacinamide, azelaic acid, kojic acid, alpha arbutin, tea tree oil, oat, shea butter, chamomile, avobenzone, zinc oxide.
- **FR1.5** "Save changes" keeps the edits, "Cancel" discards them, and "Reset to the found result" removes every edit. Choosing the skin type that was found counts as no edit.
- **FR1.6** After saving, the report shows the edited skin type marked "(edited by you)", the flagged allergies as pills, the removed concerns in one line, and the Skin analysis rows and Concerns list without the removed concerns.

### FR2 The edits reach the recommendations

- **FR2.1** The edits are kept in the browser session only (`sessionStorage`, key `df_edits`) and are removed when a new analysis is stored. They are never sent anywhere except as in FR2.2 and FR3.
- **FR2.2** The recommendations page applies the skin type and concern edits to the analysis before asking for products, and sends the allergies with the request. A changed edit asks for products again.

### FR3 The recommend route

- **FR3.1** `POST /api/recommend` accepts an optional top-level `allergies` list of ingredient ids next to `analysis`. Values that are not on the fixed list are dropped. The §8 `analysis` object is not changed.
- **FR3.2** No product that contains a flagged ingredient is picked, judged through the same ingredient lookup as the other avoid rules. A flagged fragrance also removes products that are not marked fragrance-free. This holds for every budget tier, including when a step falls back to another tier.
- **FR3.3** The cache key includes the allergies, so two requests that differ only in allergies never share an answer. The allergies are not sent to the model and do not appear in its prompt.

### FR4 The pure logic

- **FR4.1** A pure module holds the allergy list, the shape of the edits, reading saved edits safely (anything unreadable means no edits), cleaning the allergy list, and applying the skin type and concern edits to a copy of an analysis.

## Non-Functional Requirements

- **NFR1** SPEC §8 and the response shape of `/api/recommend` are not changed. A request without `allergies` behaves exactly as before.
- **NFR2** The edits are not stored on the server, in a database or in a log, and no analytics are added to any page.
- **NFR3** Controls are touch friendly (at least 44 px high) and the panel works on a phone-sized screen. Styling is Tailwind classes only with the brand teal and the amber accent for warnings.
- **NFR4** The pure logic and the route behaviour are covered by `node:test` tests, including a test that a flagged ingredient never appears in any picked product for every skin type and budget tier on the real catalogue.

## Constraints

- No new dependency. The edit list is a closed list, so nothing typed by the user reaches the matching code or a prompt.

## Assumptions

- The fifteen allergy options in FR1.4 cover the ingredients the catalogue uses that people commonly react to; a longer or free-text list is a later decision.
- A user who removes a concern still gets the products for the concerns that remain; removing every concern gives the general routine for the chosen skin type.

## Out of scope

- Browser-only mode and filling missing AI fields from the browser analysis, free-text allergies, saving edits across visits, an edit panel when there is no AI result.

## Assumptions & Open Questions

None.
