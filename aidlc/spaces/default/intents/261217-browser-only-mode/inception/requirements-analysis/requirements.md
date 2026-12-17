# Requirements — Browser-only mode (no vision model)

## Sources

- [desc] Initial description: with the public flag `NEXT_PUBLIC_REPORT_SOURCE=browser`, do not call the vision model at all; build the analysis for the report and the recommendations from the browser-side MediaPipe skin analysis; the AI is only the backup when the browser analysis fails.
- [scope] Workflow-selected scope: express.
- SPEC.md §8 (the frozen analysis contract), §6 US-4 and US-5, §11; the upload page, `lib/faceCheck.ts` (the browser-side `SkinAnalysis`), `lib/reportRows.ts` (`readReportSource`) and `lib/recommendInput.ts` as they are on `main` (the code knowledge base).
- Project rules: never change SPEC §8; photos are never stored; no analytics on the upload page; keys server-only; no new dependency; `lib/recommendInput.ts` is a server module and must not reach the browser bundle.
- [assumption] The existing flag `NEXT_PUBLIC_REPORT_SOURCE` is reused rather than adding a second flag, so one setting says "the browser analysis is the source".

## Intent Analysis

The vision model is the main cost of the app, and the browser already produces its own analysis (skin type, acne, pores, dark spots, redness). With the flag set to `browser`, that browser result becomes the analysis: it is converted to the SPEC §8 shape, stored, and used by the report and the recommendations, and the photo is never sent to the vision model. If the browser analysis is missing or unusable, the existing AI path runs as the backup. With the flag unset the app behaves exactly as today.

Type: new behaviour in the upload flow plus one pure conversion module. Complexity: simple. Depth: Minimal (express plan).

## Functional Requirements

### FR1 Choosing the path

- **FR1.1** When the flag is `browser` and the browser-side analysis can be converted (FR2), the upload page stores the converted analysis (`df_analysis`) and the browser analysis (`df_skin_analysis`), clears the consent, and goes to the report. It makes no request to `/api/analyze`.
- **FR1.2** In every other case (flag unset or any other value, no browser-side analysis because it failed, or a result that cannot be converted) the existing AI path runs unchanged, including its retake and retry handling.
- **FR1.3** The choice is a pure function of the flag value and the browser-side analysis, so it can be tested without a browser.

### FR2 Converting the browser analysis to the §8 shape

- **FR2.1** The skin type must be one of oily, dry, combination or normal; any other value means the result cannot be used.
- **FR2.2** Each finding that is present becomes a concern: acne becomes `acne`, pores `enlarged_pores`, dark spots `dark_spots` and redness `redness`, with its severity and its zones. Zones outside the §8 zone codes are dropped, and a zone appears once. Swellness and skin colour have no place in §8 and are left out.
- **FR2.3** `sensitivity_flags` is `["redness"]` when redness is present, else `["none"]`.
- **FR2.4** `referral_flag` is true when acne is present and severe, else false.
- **FR2.5** `confidence` is the browser value when it is low, medium or high, else low. `summary` is `null`.
- **FR2.6** The converted analysis is accepted by the recommend route's input validation, so the products page works with it.

### FR3 What the user sees

- **FR3.1** The report page works with the converted analysis: skin type, concerns, the dermatologist banner for a severe concern or `referral_flag`, and the link to the recommendations. There is no summary section because the summary is `null`.
- **FR3.2** In this mode the photo is not sent to the vision model; the only network request for the analysis step is none. (Product explanation sentences still use the model, from the product data only.)

### FR4 Documentation

- **FR4.1** The README AI note says what the flag now does and that a redeploy is needed to change it; SPEC §15 gets one row. SPEC §8 is not touched.

## Non-Functional Requirements

- **NFR1** No new dependency, no new environment variable, and SPEC §8 and the route responses are unchanged.
- **NFR2** The conversion module is pure TypeScript and client-safe: it imports no server module (the upload page must not reach `lib/recommendInput.ts` or the provider layer).
- **NFR3** The pure logic is covered by `node:test` tests, including that a converted analysis passes the recommend input validation.

## Constraints

- No photo bytes leave the browser in this mode. The browser-side analysis is lower quality than the model's (it estimates from pixel brightness and landmark zones), which is the accepted trade for saving the cost.

## Assumptions

- A dark, blurry or off-angle photo is not judged by any model in this mode; only the browser face check (no face, more than one face) runs before the analysis. The `usable: false` retake messages are therefore produced only on the AI path.

## Out of scope

- Filling other missing AI fields from the browser result when the AI is on, a second flag, editing the converted analysis, a confidence warning on the report.

## Assumptions & Open Questions

None.
