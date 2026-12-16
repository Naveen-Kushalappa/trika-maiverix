# Cross-Unit Traceability: Footer Links, Header Menu and Step Icons

Verdict: **PASS**. All 21 requirement IDs are built; none is uncovered. This work has no Units (express scope), so every row belongs to the single Code Generation pass.

| ID | Built in | Checked by |
|----|----------|------------|
| FR1.1 | `lib/site.ts` | `__tests__/site.test.ts` (Node) |
| FR1.2 | `lib/site.ts`, `app/_components/SiteHeader.tsx` | `__tests__/site.test.ts` (Node) |
| FR1.3 | `app/_components/SiteHeader.tsx` | manual browser check for the look, not run |
| FR2.1 | `lib/site.ts` | `__tests__/site.test.ts` (Node) |
| FR2.2 | `app/_components/SiteFooter.tsx` | `__tests__/site.test.ts` (Node) |
| FR3.1 | `lib/pages.ts`, `app/faq/page.tsx` | `__tests__/pages.test.ts` (Node) |
| FR3.2 | `lib/pages.ts`, `app/about/page.tsx` | `__tests__/pages.test.ts` (Node) |
| FR3.3 | `lib/pages.ts`, `app/terms/page.tsx` | `__tests__/pages.test.ts` (Node) |
| FR3.4 | `lib/pages.ts`, `app/disclaimer/page.tsx` | `__tests__/pages.test.ts` (Node) |
| FR3.5 | `lib/pages.ts`, `app/privacy/page.tsx` | `__tests__/pages.test.ts` (Node, text check) |
| FR3.6 | `app/*/page.tsx` | `__tests__/site.test.ts` route-exists check (Node) |
| FR4.1 | `app/page.tsx`, `app/_components/StepIcon.tsx` | `__tests__/site.test.ts` (Node, text check) |
| FR4.2 | `app/_components/StepIcon.tsx` | `__tests__/site.test.ts` (Node, text check) |
| FR4.3 | `app/_components/StepIcon.tsx` | `__tests__/site.test.ts` (Node, text check) |
| FR4.4 | `app/page.tsx` | `__tests__/site.test.ts` (Node, text check) |
| FR4.5 | `app/page.tsx` | manual browser check, not run |
| NFR1 | `app/_components/SiteHeader.tsx` | manual browser check, not run |
| NFR2 | `app/_components/ContentPage.tsx` | manual browser check, not run |
| NFR3 | `app/_components/StepIcon.tsx` | manual browser check, not run |
| NFR4 | `app/privacy/page.tsx` and the other new routes | `npm run build`, `npx tsc --noEmit` (Node) |
| NFR5 | `__tests__/site.test.ts` | full suite 47 of 47 through the runner script (Node) |

Every "Node" entry ran in Node, not in a browser or a DOM emulator.
