# Requirements Analysis Questions

Request: "FAQ Privacy About Us Terms & Conditions Disclaimer Get Started make these chnages. Also in menu remove home, how it works . Add About Us in header menu. In home page, how it works section instead of text add steps as image"

Reading of the request: the footer links become FAQ, Privacy, About Us, Terms & Conditions, Disclaimer and Get Started; the header menu loses Home and How it works and gains About Us (so it holds About Us, Privacy and Get started); the homepage "How it works" section shows its four steps as images instead of text.

Context: only `/`, `/consent`, `/upload/guide`, `/upload` and `/report` exist today. There is no FAQ, About Us, Terms or Disclaimer page, and Privacy in the menu goes to the consent page. `public/` holds only unused starter icons.

## Q1. [Product] What should the FAQ, About Us, Terms & Conditions and Disclaimer links open?

A. Four new pages, each with draft text I write for you to review (the Terms & Conditions text is a draft and needs legal review before launch)
B. Four new pages, each showing a short "Coming soon" placeholder under the DailyFace header and footer
C. No new pages: the links stay in the menu and footer but are marked "coming soon" and go nowhere yet
X. Other (please specify)

[Answer]: A

## Q2. [Product] Where should the Privacy link (header and footer) go?

A. The existing consent page (`/consent`), which already explains how the photo is used
B. A new Privacy page (`/privacy`) with a short privacy summary
X. Other (please specify)

[Answer]: B

## Q3. [Design] Where do the step images in "How it works" come from?

The four steps are: agree to how your photo is used, follow the photo guide, upload or take a photo, read your skin report.

A. I draw one simple illustration per step as an SVG, with the step title under each image
B. I will supply the images (you give me their file paths)
C. Simple numbered icons (1 to 4) as SVG, with the step title under each
X. Other (please specify)

[Answer]: C
