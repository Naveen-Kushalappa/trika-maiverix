# Code Generation Plan Approval

AI-DLC built this plan without asking because plan approval is off for this
piece of work. This file is the record and asks nothing; to look at a plan
before it is built, ask in chat.

## Plan Approval

Built without asking: plan approval is off for this piece of work (from scope express).

- Builds: a "Where to buy" link on every product card that opens a Google search built from the product's brand and name
- Touches: new `lib/productLinks.ts` and `__tests__/productLinks.test.ts`; edit to `app/_components/ProductCard.tsx`; `SPEC.md` (§15 row only); no new dependency, no server change
- Tests: about 6 `node:test` cases in one new file, written after the helper (the team's test-after cadence for modules that are not the B2, B3 and B6 rules code)
- Design inputs: `requirements.md` (FR1, NFR1 to NFR3), `app/_components/ProductCard.tsx`, `lib/recommendations.ts`.

Full plan: aidlc/spaces/default/intents/261217-product-links/construction/code-generation/code-generation-plan.md
Test instructions: aidlc/spaces/default/intents/261217-product-links/construction/code-generation/unit-test-instructions.md

[Approval Fingerprint]: sha256:v3:6acfdc6a644c2de40c14ae0bbc46d86dada55662b503061a906318e03453a47e
[Planned Source]: caec6b399cba35d0de7db72045ab8e0394ed505d83ef8cd5a809f7afa03e49bd


[Answer]: Plan approval off
