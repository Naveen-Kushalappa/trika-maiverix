# Requirements Analysis Questions: filter warning

Request: "if image filters were present in uploaded file show a warning and proceed with analysis"

## Q1. [product owner] Where should the filter warning appear?

Today the app leaves the upload page as soon as the result is ready and opens the report, so a message on the upload page would add an extra stop. The report already has an amber notice style that the warning can use.

A. At the top of the report page only
B. At the top of the report page and of the recommendations page
C. On the upload page, with a "Continue to report" button, before the report opens
X. Other (please specify)

[Answer]: C

## Q2. [product owner] What should the warning say?

The current filter message asks for another photo, so it does not fit a warning that carries on with the report.

A. "Your photo seems to have a filter, so these results may vary. For the best results, use a photo without filters."
B. "Filter detected. Results may vary."
C. Option A's text, plus a link to take a new photo
X. Other (please specify)

[Answer]: A

## Q3. [product owner] What should happen when a filter hides the face so much that the skin cannot be read?

Examples are a mask, stickers or a cartoon effect over the face. Earlier, you chose to ask for a new photo in a case like this. This checks that the choice still holds, because it is the one case where a filtered photo would not get a report.

A. Ask for a new photo, as the app does today when the face is not visible
B. Always show a report with the warning, even if it says very little
X. Other (please specify)

[Answer]: A
