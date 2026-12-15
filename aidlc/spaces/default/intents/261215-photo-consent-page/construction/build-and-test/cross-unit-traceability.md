# Cross-Unit Traceability

Verdict: PASS. All 18 requirement IDs are covered, none uncovered, none handed off.

| ID | Covered | Built in |
|---|---|---|
| FR1.1 | yes | `app/consent/page.tsx` |
| FR1.2 | yes | `__tests__/consent.test.ts` |
| FR1.3 | yes | `lib/consent.ts` |
| FR1.4 | yes | `app/consent/page.tsx` |
| FR1.5 | yes | `__tests__/consent.test.ts` |
| FR1.6 | yes | `__tests__/consent.test.ts` |
| FR2.1 | yes | `__tests__/consent.test.ts` |
| FR2.2 | yes | `app/upload/page.tsx` |
| FR2.3 | yes | `lib/consent.ts` |
| FR3.1 | yes | `app/_components/ConsentGuard.tsx` |
| FR3.2 | yes | `app/upload/page.tsx` |
| FR3.3 | yes | `app/report/page.tsx` |
| FR3.4 | yes | `app/consent/page.tsx` |
| FR4.1 | yes | `app/upload/guide/page.tsx` |
| NFR1 | yes | `__tests__/consent.test.ts` |
| NFR2 | yes | `app/consent/page.tsx` |
| NFR3 | yes | `app/consent/page.tsx` |
| NFR4 | yes | `lib/consent.ts` |

Rows whose target is a page file are covered by code, not by an automated test; they await the browser checks.
