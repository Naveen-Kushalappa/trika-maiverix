# Requirements Analysis Questions: Product Recommendations with Budget Selector (US-6)

Source: "Build product recommendations with budget selector refer US-6". US-6 is in `SPEC.md` section 6. The related plan tasks are B3, B4, C3 and C4 in `PLAN.md`. The branch is `feat/c3-recommendations-budgetselector`.

## Question 1: How much of US-6 should this piece of work build?

The catalogue (`data/catalogue.json`, 44 products), the ingredient lookup (`lib/ingredientMap.ts`) and the explanation guard (`lib/explanationGuard.ts`) already exist. The product-picking rules (B3), the `/api/recommend` route (B4), the `/recommendations` page (C3) and the Report link (C4) do not. The plan gives B3 and B4 to another developer and C3 and C4 to you.

A. Page only (C3 and C4): the `/recommendations` page with the budget selector, product cards grouped by step, a link from the report page, built against a mock `/api/recommend` response
B. Page and picking rules (B3 and C3/C4): everything in A, plus the tested pure functions that choose the products, run on the real catalogue
C. Everything in US-6 (B3, B4, C3, C4): also the `/api/recommend` route, with a plain fallback "why this suits you" text when no AI model is connected
X. Other (please specify)

[Answer]: A

## Question 2: What should happen when a budget tier has no product for a step?

Premium has only 4 products, so choosing Premium can leave a step such as cleanser empty. US-6 AC6 says sunscreen is always recommended.

A. Show the step with a short "No product in this budget" note, and for sunscreen only, fall back to the nearest tier and label it with its real price band
B. Show the "No product in this budget" note for any empty step, including sunscreen, and never mix tiers
C. Fill any empty step from the nearest tier, labelled with its real price band
X. Other (please specify)

[Answer]: A
