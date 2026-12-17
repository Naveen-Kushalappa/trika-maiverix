# Requirements: filter warning

Sources: the request ("if image filters were present in uploaded file show a warning and proceed with analysis"), the answers Q1 to Q3 in `requirements-analysis-questions.md`, SPEC.md, the project rules, and the code scan in `../reverse-engineering/developer-scan.md`.

## Intent analysis

Today a photo with a filter is refused: the person is asked for another photo and gets no report. If the AI does analyse a filtered photo, the person is never told about the filter. The goal is that a person with a filtered photo still gets their report, and knows before reading it that the results may vary.

This is a small enhancement to existing code. It touches the AI instructions, the check on the AI's answer, the upload page and SPEC.md.

## Functional requirements

### FR1. A filtered photo is analysed

- **FR1.1** The AI instructions ask for a full analysis, marked usable with the reason `filter_detected`, when a filter or heavy editing is seen and the face can still be read. *(Request)*
  - Pass: the instructions say this, and no longer tell the AI to refuse such a photo or to leave the reason empty for it.
- **FR1.2** The check on the AI's answer keeps `filter_detected` when the photo is usable, on the server and in the browser. *(Request)*
  - Given a complete analysis marked usable with `filter_detected`, when it is checked, then the analysis and the reason are both kept.
  - Given a complete analysis marked usable with any of the other four reasons, when it is checked, then the reason is cleared, as today.
- **FR1.3** When a filter hides the face so that the skin cannot be read, the person is asked for a new photo. *(Q3)*
  - Given an answer marked not usable, with any of the five reasons, when it reaches the upload page, then the retake message is shown and no report is stored, as today.

### FR2. The person sees a warning before the report

- **FR2.1** When the result is usable with `filter_detected`, the upload page shows an amber warning and does not open the report by itself. *(Q1)*
- **FR2.2** The warning reads exactly: "Your photo seems to have a filter, so these results may vary. For the best results, use a photo without filters." *(Q2)*
- **FR2.3** The warning has a "Continue to report" button, which opens the full report for that photo without a second analysis. *(Q1, request)*
- **FR2.4** When the person chooses another photo while the warning is showing, the warning goes away. *(Derived from Q1: the warning belongs to the photo that was analysed)*
- **FR2.5** When the result is usable with no filter reason, the report opens straight away with no warning, as today. *(Request: only filtered photos get a warning)*
- **FR2.6** The warning has a "Choose another photo" link, which clears the photo and the warning and shows the empty upload page. *(Asked for after Build and Test)*

### FR3. The spec matches the app

- **FR3.1** SPEC.md US-3 gains an acceptance criterion for the filter warning, and SPEC.md section 15 gains one line for this feature. *(Project rule)*

## Non-functional requirements

- **NFR1. Contract unchanged.** SPEC.md section 8 is not edited, and no field or value is added to the result. *(Project rule)*
- **NFR2. Privacy unchanged.** Photos are still processed in memory only, with no analytics on the upload page. *(Project rule)*
- **NFR3. Accessible warning.** Screen readers announce the warning when it appears, and the "Continue to report" button works by keyboard and is at least 44 px high, like the app's other buttons. *(Existing app convention)*
- **NFR4. No extra AI calls.** A filtered photo uses the same number of AI calls as any other photo. *(The app allows 150 analyses a day)*
- **NFR5. Checks pass.** Each changed `lib/` module has `node:test` cases for the new behaviour, and the tests, lint and build pass. *(Project rule)*

## Constraints

- Section 8 is frozen. Its allowed reasons already include `filter_detected`.
- Styling uses Tailwind classes and the existing amber warning colours.
- The change goes to `main` by pull request. Mahantha reviews it and Naveen merges it.
- PLAN.md sets submission for Thursday 17 December and allows only P1 bug fixes on Friday 18 December.

## Assumptions

- **A1.** "Usable" together with `filter_detected` is allowed by section 8, because no sentence there forbids it. Owner: the team, in the pull request review. Status: not confirmed.
- **A2.** The AI notices filters often enough for the warning to be useful. It is the only filter detector, and nobody has measured it. Owner: the team, by trying real filtered photos. Status: not confirmed.

## Out of scope

- Removing a filter from a photo, or correcting the results for it.
- A filter detector other than the AI.
- A warning on the report or recommendations pages (Q1 places it on the upload page).
- Changes to the retake flow for dark, blurry, hidden-face or multiple-face photos.
- Two existing problems found in the scan: the dermatologist banner that ignores `severe` concerns, and an old browser skin result that can outlive a new photo.

## Open questions

None for the build. A1 and A2 are for the team to confirm.
