# Requirements: Consent Before Photo Upload

## Intent Analysis

Initial description: build a consent page before uploading a photo, with consent captured before upload in line with India's DPDP Act principles, per US-1 in SPEC.md. [desc]

The user must be told, in plain language, how their face photo is used and must actively agree before any photo can be chosen, captured or sent for analysis. Today no consent step exists. [memory: codekb architecture.md]

## Functional Requirements

### FR1. Consent page
- FR1.1 The system shall provide a `/consent` page that shows a notice before any photo is taken or chosen. [SPEC US-1 AC1]
- FR1.2 The notice shall state that: the photo is used only for analysis; the photo is not stored; and the result is cosmetic guidance, not medical advice. [SPEC US-1 AC1, Q2: A]
- FR1.3 The notice shall be written in plain English. [Q3: C]
- FR1.4 The page shall show an unticked "I agree" checkbox, and the Continue button shall stay disabled until the checkbox is ticked. [SPEC US-1 AC2]
- FR1.5 The page shall not show a storage opt-in option. [Q2: A]
- FR1.6 The page shall not offer a withdraw-consent control. [Q3: C]

### FR2. Consent applies to each analysis
- FR2.1 The system shall record consent only after the user ticks "I agree" and presses Continue, and shall hold it only for one photo analysis. [Q1: B]
- FR2.2 The system shall clear the recorded consent once an analysis finishes or fails, and when the user starts over, so the next photo needs fresh consent. [Q1: B]
- FR2.3 The recorded consent shall carry the time it was given and a notice version label. [assumption]

### FR3. Gating every entry point
- FR3.1 The system shall send the user to `/consent` when they open `/upload/guide` or `/upload` without recorded consent. [Q4: A]
- FR3.2 The camera button, the file chooser and the submit action on `/upload` shall each refuse to run without recorded consent. [Q4: A]
- FR3.3 The landing page's start button and the report page's "Start over" and "Analyse another photo" links shall lead to `/consent`. [Q4: A, SPEC section 5 flow]
- FR3.4 After consent, Continue shall lead to `/upload/guide`. [SPEC section 5 flow]

### FR4. Guide page text
- FR4.1 The guide page's existing privacy sentence shall be replaced with a short pointer to the consent notice. [Q4: A]

## Non-Functional Requirements

- NFR1 Privacy: the consent step shall add no storage of photos and no third-party analytics to the consent or upload pages. Pass: no new network request on `/consent` apart from the app's own assets. [SPEC section 12]
- NFR2 DPDP principles: the notice shall be specific (one purpose: skin analysis), plain and unambiguous, and consent shall be given by a clear action (ticking the box); no box is ticked by default. Pass: reviewer checks the screen against these four points.
- NFR3 Usability: the consent page shall work on a mid-range Android phone in Chrome, and the checkbox and button shall be operable with keyboard and screen reader (labelled checkbox). [SPEC section 12]
- NFR4 Testability: the consent rules (record, expire, check) shall be pure functions in `lib/` testable with `node:test` and no new dependencies. [SPEC section 15; codekb code-quality-assessment.md]

## Acceptance Criteria (Given/When/Then)

- Given a new visitor, when they open `/upload` directly, then they land on `/consent`.
- Given the consent page, when the box is unticked, then Continue is disabled; when ticked, Continue is enabled and leads to `/upload/guide`.
- Given consent was given, when the analysis finishes, then opening `/upload` again redirects to `/consent`.
- Given no consent, when the camera or submit action is triggered programmatically, then nothing is captured or sent. (edge case)
- Given the report page, when "Analyse another photo" is pressed, then the user lands on `/consent`.

## Constraints

- Next.js 16 app with `cacheComponents` enabled; read `node_modules/next/dist/docs/` before writing Next.js code. [codekb technology-stack.md]
- No new dependencies. [SPEC section 15]
- `/api/analyze` is a stub; any consent check is client-side only for now. [codekb api-documentation.md]

## Assumptions

- [assumption] Consent is kept in `sessionStorage` on the user's device only. Owner: team. Status: unvalidated.
- [assumption] "Every analysis" (Q1: B) is read as: consent is needed again for each new photo analysis, so no withdraw control (Q3: C) is needed because consent ends with each analysis. Status: unvalidated.
- [assumption] A client-side check is enough for the hackathon, since the server keeps no state. Status: unvalidated.

## Out of Scope

- Hindi or other languages, a withdraw control, a storage opt-in, server-side consent records, user accounts, and a rewrite of the landing page beyond its start link. [Q2, Q3, SPEC section 3]

## Open Questions

- None blocking. The consent notice wording needs sign-off from whoever owns legal review before any public launch.

## Sources

- [desc] Initial description: build a consent page before uploading a photo, consent captured before upload in line with India's DPDP Act principles, per US-1 in SPEC.md
- [scope] Workflow-selected scope: express
- SPEC.md US-1, sections 3, 5, 12, 15
- [Q1] Every analysis; [Q2] No storage, no opt-in; [Q3] English only, no withdraw; [Q4] Replace line, gate all entries (`requirements-analysis-questions.md`)
- Code knowledge base: `aidlc/spaces/default/codekb/trika-maiverix/`

## Assumptions & Open Questions

Three assumptions are listed above, none blocking.
