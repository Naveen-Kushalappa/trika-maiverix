# Cross-unit traceability — Demo load readiness

Source: `aidlc engine sensor-traceability --stage build-and-test`, run as written.

## Verdict: PASS

`{"pass":true,"uncovered":[], ...}`: 25 requirement IDs traced, 25 covered, 0 uncovered, 0 handed off. This is a zero-Unit (express) plan, so every ID is built by the stage-level `code-generation` and there is no per-Unit owner.

## Coverage per ID

| ID | Covered | Owning stage | Target file |
|---|---|---|---|
| FR1.1 | yes | code-generation | lib/recommendService.ts |
| FR1.2 | yes | code-generation | lib/recommendService.ts |
| FR1.3 | yes | code-generation | lib/recommendService.ts |
| FR1.4 | yes | code-generation | lib/recommendService.ts |
| FR1.5 | yes | code-generation | lib/recommendService.ts |
| FR2.1 | yes | code-generation | app/upload/page.tsx |
| FR2.2 | yes | code-generation | lib/analyzeOutcome.ts |
| FR2.3 | yes | code-generation | app/upload/page.tsx |
| FR2.4 | yes | code-generation | lib/analyzeOutcome.ts |
| FR2.5 | yes | code-generation | app/upload/page.tsx |
| FR2.6 | yes | code-generation | lib/analyzeService.ts |
| FR3.1 | yes | code-generation | app/api/analyze/route.ts |
| FR4.1 | yes | code-generation | lib/llm/config.ts |
| FR4.2 | yes | code-generation | app/upload/page.tsx |
| FR5.1 | yes | code-generation | scripts/load-test.mjs |
| FR5.2 | yes | code-generation | scripts/loadTestCore.mjs |
| FR5.3 | yes | code-generation | scripts/loadTestCore.mjs |
| FR5.4 | yes | code-generation | scripts/load-test.mjs |
| FR5.5 | yes | code-generation | README.md |
| FR5.6 | yes | code-generation | scripts/load-test.mjs |
| FR6.1 | yes | code-generation | README.md |
| NFR1 | yes | code-generation | lib/llm/config.ts |
| NFR2 | yes | code-generation | app/upload/page.tsx |
| NFR3 | yes | code-generation | __tests__/analyzeService.test.ts |
| NFR4 | yes | code-generation | __tests__/recommendSecurity.test.ts |

## Uncovered elements

None.
