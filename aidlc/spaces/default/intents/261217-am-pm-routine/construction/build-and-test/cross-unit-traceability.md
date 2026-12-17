# Cross-unit traceability — AM/PM routine

Source: `aidlc engine sensor-traceability --stage build-and-test`, run as written.

## Verdict: PASS

`{"pass":true,"uncovered":[], ...}`: 14 requirement IDs traced, 14 covered, 0 uncovered, 0 handed off. This is a zero-Unit (express) plan, so every ID is built by the stage-level `code-generation` and there is no per-Unit owner.

## Coverage per ID

| ID | Covered | Owning stage | Target file |
|---|---|---|---|
| FR1.1 | yes | code-generation | lib/routine.ts |
| FR1.2 | yes | code-generation | lib/routine.ts |
| FR1.3 | yes | code-generation | lib/routine.ts |
| FR1.4 | yes | code-generation | lib/routine.ts |
| FR1.5 | yes | code-generation | lib/routine.ts |
| FR2.1 | yes | code-generation | lib/routine.ts |
| FR2.2 | yes | code-generation | lib/routine.ts |
| FR2.3 | yes | code-generation | lib/routine.ts |
| FR2.4 | yes | code-generation | lib/routine.ts |
| FR3.1 | yes | code-generation | app/recommendations/page.tsx |
| FR3.2 | yes | code-generation | app/recommendations/page.tsx |
| NFR1 | yes | code-generation | lib/routine.ts |
| NFR2 | yes | code-generation | __tests__/routine.test.ts |
| NFR3 | yes | code-generation | app/recommendations/page.tsx |

## Uncovered elements

None.
