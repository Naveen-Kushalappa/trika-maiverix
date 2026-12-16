# Requirements Analysis Questions

Request: build a consent page before uploading a photo, so consent is captured before upload, in line with India's DPDP Act principles (SPEC.md US-1: notice screen + required "I agree" checkbox).

What the code scan found: no consent code exists today. Photos can enter the flow at `/upload/guide`, and at `/upload` (camera, file chooser, submit). The report page's "Start over" and "Analyse another photo" links skip straight to `/upload/guide`. The app keeps no photos on a server and passes results between pages only through `sessionStorage`.

## Q1. [Product] How long does one consent last?
Why: DPDP asks for consent that is specific and informed. The longer it lasts, the fewer clicks for the user, but the less fresh it is.

A. Once per browser tab session: the user ticks once, and it holds until the tab is closed (works with "Analyse another photo")
B. Every analysis: the user must tick again before each photo is analysed
X. Other (please specify)

[Answer]: B

## Q2. [Product] What should the consent screen say about storing the photo?
Why: US-1 says the photo is "not stored after the session unless the user opts in". The app has no storage today, so an opt-in would control nothing yet.

A. State plainly that the photo is used only for analysis and is not stored at all; no opt-in option is shown
B. Show a second, optional, unticked checkbox "Keep my photo for future use", saved as a preference only (no storage is built now)
X. Other (please specify)

[Answer]: A

## Q3. [Product] Should the user be able to withdraw consent, and should the notice be in more than English?
Why: DPDP principles include easy withdrawal and a notice the user can understand.

A. English only; a visible "Withdraw consent" link that clears consent and returns to the consent page
B. English and Hindi notice (language toggle); same withdraw link
C. English only, no withdraw link (consent simply ends with the session)
X. Other (please specify)

[Answer]: C

## Q4. [Developer] What should happen to the existing privacy line on the guide page and to the report-page links that skip consent?
Why: The guide page already has a privacy sentence that would overlap with the new notice, and two report-page links go straight to the upload guide.

A. Replace the guide page's privacy sentence with a short pointer to the consent notice, and send every entry point through the consent check
B. Leave the guide page text as it is, and send every entry point through the consent check
X. Other (please specify)

[Answer]: A
