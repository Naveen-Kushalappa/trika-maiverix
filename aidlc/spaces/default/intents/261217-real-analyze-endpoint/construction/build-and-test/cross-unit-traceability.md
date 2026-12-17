# Cross-unit traceability — A3, A4 and A5

Source: `aidlc engine sensor-traceability --stage build-and-test`, run as written, no pipe.

## Verdict: PASS

`{"pass":true,"uncovered":[], ...}`: 46 requirement IDs traced, 46 covered, 0 uncovered, 0 handed off. This is a zero-Unit (express) plan, so every ID is built by the stage-level `code-generation` and there is no per-Unit owner.

## Coverage per ID

| ID | Covered | Owning stage | Target file |
|---|---|---|---|
| FR1.1 | yes | code-generation | lib/analyzeUpload.ts |
| FR1.2 | yes | code-generation | lib/analyzeUpload.ts |
| FR1.3 | yes | code-generation | lib/analyzeService.ts |
| FR1.4 | yes | code-generation | lib/qualityMessages.ts |
| FR1.5 | yes | code-generation | app/api/analyze/route.ts |
| FR2.1 | yes | code-generation | lib/analyzePrompt.ts |
| FR2.2 | yes | code-generation | lib/analyzeService.ts |
| FR2.3 | yes | code-generation | lib/analyzePrompt.ts |
| FR2.4 | yes | code-generation | lib/analyzeService.ts |
| FR3.1 | yes | code-generation | lib/contract.ts |
| FR3.2 | yes | code-generation | lib/contract.ts |
| FR3.3 | yes | code-generation | lib/contract.ts |
| FR3.4 | yes | code-generation | __tests__/contract.test.ts |
| FR4.1 | yes | code-generation | lib/analyzePrompt.ts |
| FR4.2 | yes | code-generation | lib/analyzeSummary.ts |
| FR4.3 | yes | code-generation | lib/analyzeSummary.ts |
| FR5.1 | yes | code-generation | app/upload/page.tsx |
| FR5.2 | yes | code-generation | app/upload/page.tsx |
| FR5.3 | yes | code-generation | app/upload/page.tsx |
| FR5.4 | yes | code-generation | app/upload/page.tsx |
| FR5.5 | yes | code-generation | lib/analyzeOutcome.ts |
| FR5.6 | yes | code-generation | app/upload/page.tsx |
| FR6.1 | yes | code-generation | lib/llm/gemini.ts |
| FR6.2 | yes | code-generation | lib/llm/config.ts |
| FR7.1 | yes | code-generation | .env.example |
| NFR1.1 | yes | code-generation | lib/analyzeService.ts |
| NFR1.2 | yes | code-generation | lib/analyzeService.ts |
| NFR1.3 | yes | code-generation | lib/analyzeSummary.ts |
| NFR2.1 | yes | code-generation | lib/analyzeService.ts |
| NFR2.2 | yes | code-generation | __tests__/recommendSecurity.test.ts |
| NFR2.3 | yes | code-generation | app/upload/page.tsx |
| NFR2.4 | yes | code-generation | lib/analyzeUpload.ts |
| NFR2.5 | yes | code-generation | lib/contract.ts |
| NFR2.6 | yes | code-generation | lib/analyzePrompt.ts |
| NFR3.1 | yes | code-generation | lib/llm/config.ts |
| NFR3.2 | yes | code-generation | lib/analyzeService.ts |
| NFR3.3 | yes | code-generation | lib/analyzeService.ts |
| NFR4.1 | yes | code-generation | lib/analyzeService.ts |
| NFR4.2 | yes | code-generation | lib/analyzeService.ts |
| NFR4.3 | yes | code-generation | lib/analyzeService.ts |
| NFR5.1 | yes | code-generation | lib/analyzeService.ts |
| NFR6.1 | yes | code-generation | __tests__/analyzeSummary.test.ts |
| NFR6.2 | yes | code-generation | README.md |
| NFR6.3 | yes | code-generation | __tests__/analyzeService.test.ts |
| NFR6.4 | yes | code-generation | __tests__/analyzeOutcome.test.ts |
| NFR7.1 | yes | code-generation | lib/analyzeService.ts |
| NFR7.2 | yes | code-generation | app/api/analyze/route.ts |

## Uncovered elements

None.

## Findings for the approval gate

"Covered" means built, not verified: a covered ID can still be `Unverified` in the Target Verification Matrix (see `build-and-test-summary.md`). The sensor maps NFR1.3 to `lib/analyzeSummary.ts` and NFR6.2 to `README.md`; these mappings are loose, and the matrix does not rely on them for its verdicts.

Browser behaviour: the page-level IDs (FR5.1 to FR5.4) are built in `app/upload/page.tsx`, which has no automated test. Their decision logic is tested in Node through `lib/analyzeOutcome.ts`; only the upload-to-report success path was run in a real browser (the person's session, driven by the conductor).
