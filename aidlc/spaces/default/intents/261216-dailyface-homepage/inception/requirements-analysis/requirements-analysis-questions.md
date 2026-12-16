# Requirements Analysis Questions

Request: "create a homepage with header,footer layout. Logo,copyright need to be added. application name is DailyFace. ask details if needed."

Context: the homepage (`app/page.tsx`) is still the create-next-app starter, and `app/layout.tsx` has no header, footer, logo or app name (metadata says "Create Next App"). PLAN.md task C2 asks for a landing page with a value proposition, a call to action to the consent page, and a disclaimer, with no Next.js boilerplate left.

## Q1. [Design] Where does the DailyFace logo come from?

There is no logo file in `public/` yet, only the Next.js starter icons.

A. I create a simple DailyFace wordmark as an SVG (no outside file needed)
B. I will supply a logo file (you give me its path)
C. Text only: show the name "DailyFace" with no graphic
X. Other (please specify)

[Answer]: X. Will add the logo later; add text now.

## Q2. [Product] What should the header contain?

A. Logo and app name only
B. Logo and app name, plus a "Get started" button that goes to the consent page
C. Logo and app name, plus navigation links (for example Home and How it works)
X. Other (please specify)

[Answer]: C. Plus navigation links (which links: see Q6)

## Q3. [Product] What should the footer contain besides the copyright?

The SPEC says a disclaimer must always be visible: "Daily Face gives cosmetic guidance, not a medical diagnosis."

A. Copyright only
B. Copyright plus the cosmetic-guidance disclaimer
C. Copyright, the disclaimer, and a link to the consent page ("How your photo is used")
X. Other (please specify)

[Answer]: X. Copyright and disclaimer; should have some footer links if possible (which links: see Q7)

## Q4. [Product] What should the copyright line say?

The year is filled in automatically so it never goes out of date.

A. "© <year> DailyFace. All rights reserved."
B. "© <year> Trika Technologies. All rights reserved."
C. "© <year> DailyFace by Trika Technologies. All rights reserved."
X. Other (please specify)

[Answer]: C

## Q5. [Design] Where should the header and footer appear?

Putting them in the shared layout means every page gets them, including the consent, upload, guide and report pages. Today those pages fill the whole screen on their own.

A. Every page (shared layout)
B. Homepage only
X. Other (please specify)

[Answer]: A

## Q6. [Product] Which navigation links go in the header? (follow-up to Q2)

Pages that exist today: the consent page, the photo guide, upload and report. "How it works" can be a section on the homepage.

A. Home, How it works, Get started (to the consent page)
B. Home, Get started (to the consent page)
C. Home, How it works, Privacy (to the consent page), Get started
X. Other (please specify)

[Answer]: C

## Q7. [Product] Which links go in the footer? (follow-up to Q3)

Only the consent page exists today. A link to a page that does not exist yet would be a dead link.

A. Home, Privacy (to the consent page), Get started
B. Home, Privacy (to the consent page), plus Terms and Contact marked as coming soon
C. Home and Privacy (to the consent page) only
X. Other (please specify)

[Answer]: X. Home and Get Started
