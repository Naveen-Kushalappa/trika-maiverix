# Cross-Unit Traceability — B4 recommend route and AI provider layer

Source: `aidlc engine sensor-traceability --stage build-and-test`, run exactly as written on 2026-12-17.

## Verdict: PASS

`"pass": true`, `"uncovered": []`. There are no Units in this scope (zero-Unit stage-level Code Generation), so every ID is owned by the stage-level `code-generation` and no ID is marked `N/A` or handed off (`handed_off` is absent from the output).

## Per-ID coverage

| ID | Covered | Owning stage | Target file |
|---|---|---|---|
| FR1.1 | yes | code-generation | `lib/recommendService.ts` |
| FR1.2 | yes | code-generation | `lib/recommendService.ts` |
| FR1.3 | yes | code-generation | `app/api/recommend/route.ts` |
| FR2.1 | yes | code-generation | `lib/readLimited.ts` |
| FR2.2 | yes | code-generation | `lib/recommendInput.ts` |
| FR2.3 | yes | code-generation | `lib/recommendInput.ts` |
| FR2.4 | yes | code-generation | `lib/recommendInput.ts` |
| FR2.5 | yes | code-generation | `lib/recommendInput.ts` |
| FR2.6 | yes | code-generation | `lib/recommendInput.ts` |
| FR3.1 | yes | code-generation | `lib/recommendService.ts` |
| FR3.2 | yes | code-generation | `lib/recommendService.ts` |
| FR3.3 | yes | code-generation | `lib/recommendService.ts` |
| FR3.4 | yes | code-generation | `lib/recommend.ts` |
| FR4.1 | yes | code-generation | `lib/recommendWhy.ts` |
| FR4.2 | yes | code-generation | `lib/recommendWhy.ts` |
| FR4.3 | yes | code-generation | `lib/recommendWhy.ts` |
| FR4.4 | yes | code-generation | `lib/recommendWhy.ts` |
| FR4.5 | yes | code-generation | `lib/recommendWhy.ts` |
| FR4.6 | yes | code-generation | `lib/recommendWhy.ts` |
| FR5.1 | yes | code-generation | `lib/llm/types.ts` |
| FR5.2 | yes | code-generation | `lib/recommendService.ts` |
| FR5.3 | yes | code-generation | `lib/llm/config.ts` |
| FR5.4 | yes | code-generation | `lib/llm/gemini.ts` |
| FR5.5 | yes | code-generation | `.env.example` |
| FR5.6 | yes | code-generation | `lib/recommendService.ts` |
| FR5.7 | yes | code-generation | `lib/recommendService.ts` |
| FR6.1 | yes | code-generation | `lib/llm/budget.ts` |
| FR6.2 | yes | code-generation | `lib/llm/config.ts` |
| FR6.3 | yes | code-generation | `README.md` |
| FR6.4 | yes | code-generation | `__tests__/recommendSecurity.test.ts` |
| FR7.1 | yes | code-generation | `lib/recommendService.ts` |
| FR7.2 | yes | code-generation | `lib/recommendWhy.ts` |
| FR7.3 | yes | code-generation | `lib/recommendService.ts` |
| FR8.1 | yes | code-generation | `lib/recommendClient.ts` |
| FR8.2 | yes | code-generation | `app/recommendations/page.tsx` |
| FR8.3 | yes | code-generation | `lib/recommendations.ts` |
| FR8.4 | yes | code-generation | `lib/recommendations.ts` |
| FR9.1 | yes | code-generation | `SPEC.md` |
| NFR1 | yes, through NFR1.1, 1.2, 1.3, 1.4, 1.6, 1.5 | code-generation | (children) |
| NFR2 | yes, through NFR2.1 to NFR2.5 | code-generation | (children) |
| NFR3 | yes, through NFR3.1, 3.2, 3.3, 3.4, 3.6, 3.7, 3.5, 3.8 | code-generation | (children) |
| NFR4 | yes, through NFR4.5, 4.6, 4.1, 4.2, 4.3 | code-generation | (children) |
| NFR5 | yes, through NFR5.6, 5.11, 5.12, 5.1 to 5.5, 5.7, 5.8, 5.9, 5.10 | code-generation | (children) |
| NFR6 | yes, through NFR6.1 to NFR6.3 | code-generation | (children) |
| NFR7 | yes, through NFR7.1 | code-generation | (children) |
| NFR8 | yes, through NFR8.1 to NFR8.3 | code-generation | (children) |

## Uncovered elements

None. A traceability pass is not evidence that a target was met: several covered IDs have outstanding `Unverified` rows in the Target Verification Matrix (for example NFR4.5, NFR5.7, NFR6.1, NFR8.2 and the live provider checks).

## Browser behavior

FR8.2 (the retake-photo message on `invalid_analysis`) is covered by source only: the client wrapper is tested in Node with a fake `fetch`, and the page's rendering was not run in a real browser engine or a DOM emulator.
