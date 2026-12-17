# Cross-unit traceability — Product links

Source: `aidlc engine sensor-traceability --stage build-and-test`, run as written.

## Verdict: PASS

`{"pass":true,"uncovered":[], ...}`: 8 requirement IDs traced, 8 covered, 0 uncovered, 0 handed off. This is a zero-Unit (express) plan, so every ID is built by the stage-level `code-generation` and there is no per-Unit owner.

## Coverage per ID

| ID | Covered | Owning stage | Target file |
|---|---|---|---|
| FR1.1 | yes | code-generation | app/_components/ProductCard.tsx |
| FR1.2 | yes | code-generation | lib/productLinks.ts |
| FR1.3 | yes | code-generation | app/_components/ProductCard.tsx |
| FR1.4 | yes | code-generation | app/_components/ProductCard.tsx |
| FR1.5 | yes | code-generation | lib/productLinks.ts |
| NFR1 | yes | code-generation | __tests__/productLinks.test.ts |
| NFR2 | yes | code-generation | app/_components/ProductCard.tsx |
| NFR3 | yes | code-generation | lib/productLinks.ts |

## Uncovered elements

None.
