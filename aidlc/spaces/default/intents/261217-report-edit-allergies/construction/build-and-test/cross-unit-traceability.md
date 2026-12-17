# Cross-unit traceability — Allergies and edit on the report page

Source: `aidlc engine sensor-traceability --stage build-and-test`, run as written.

## Verdict: PASS

`{"pass":true,"uncovered":[], ...}`: 16 requirement IDs traced, 16 covered, 0 uncovered, 0 handed off. This is a zero-Unit (express) plan, so every ID is built by the stage-level `code-generation` and there is no per-Unit owner.

## Coverage per ID

| ID | Covered | Owning stage | Target file |
|---|---|---|---|
| FR1.1 | yes | code-generation | app/report/page.tsx |
| FR1.2 | yes | code-generation | app/report/page.tsx |
| FR1.3 | yes | code-generation | app/report/page.tsx |
| FR1.4 | yes | code-generation | lib/userEdits.ts |
| FR1.5 | yes | code-generation | app/report/page.tsx |
| FR1.6 | yes | code-generation | app/report/page.tsx |
| FR2.1 | yes | code-generation | lib/userEdits.ts |
| FR2.2 | yes | code-generation | app/recommendations/page.tsx |
| FR3.1 | yes | code-generation | lib/recommendInput.ts |
| FR3.2 | yes | code-generation | lib/recommend.ts |
| FR3.3 | yes | code-generation | lib/recommendService.ts |
| FR4.1 | yes | code-generation | lib/userEdits.ts |
| NFR1 | yes | code-generation | __tests__/recommendInput.test.ts |
| NFR2 | yes | code-generation | app/report/page.tsx |
| NFR3 | yes | code-generation | app/report/page.tsx |
| NFR4 | yes | code-generation | __tests__/userEdits.test.ts |

## Uncovered elements

None.
