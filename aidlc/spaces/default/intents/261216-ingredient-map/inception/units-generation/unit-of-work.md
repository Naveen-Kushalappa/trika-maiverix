# Units of Work — Concern-to-ingredient map (B2)

Derived from the component catalogue (`inception/domain-design/components.md`: one component, `IngredientMap`), the decisions log (`inception/domain-design/decisions.md`: ADR-001 one module, ADR-002 data as constants, ADR-003 concern type here) and the requirements (`inception/requirements-analysis/requirements.md`: FR1–FR8, NFR1–NFR5). The person chose two units inside the one module (units-generation Q1 B).

| Unit ID | Directory | Kind | Deployment | Complexity |
|---|---|---|---|---|
| U1 | u1-ingredient-vocabulary | library | embedded (imported by the Next.js app; no runtime of its own) | M |
| U2 | u2-concern-map | library | embedded (same module as U1) | S |

## U1 — u1-ingredient-vocabulary

- **Description:** The shared ingredient vocabulary part of `IngredientMap`.
- **Responsibilities:**
  - The 34 canonical ingredient IDs of ingredient_guide.json as an exported list and type (FR1.1, FR1.2)
  - `isIngredientId()` (FR1.3)
  - The name-to-ID lookup: normalisation, the explicit synonym table, the best-guess fallback (FR7.1–FR7.5)
  - The unreviewed marker naming the sources (FR8.1)
- **Boundaries:** Knows nothing about concerns. Owns the `Ingredient` entity.
- **Implementation notes:** Pure TypeScript, named exports only, data written as typed constants (ADR-002), no I/O (NFR1). Test-first per the team's testing posture: write the U1 cases in `__tests__/ingredientMap.test.ts`, see them fail, then implement.

## U2 — u2-concern-map

- **Description:** The concern look-for/avoid part of `IngredientMap`.
- **Responsibilities:**
  - The nine SPEC §8 concern values as an exported list and type (FR2.1), with exhaustive per-concern tables (FR2.2)
  - The look-for table (FR3.1, FR3.2) and avoid table (FR4.1, FR4.2), using U1's ingredient type
  - `lookFor(concerns)` with "avoid wins" (FR5.1–FR5.3)
  - `avoid(concerns, sensitivityFlags)` with the fragrance rule (FR6.1–FR6.3)
- **Boundaries:** Uses U1's ingredient ID type; owns the `Concern` entity.
- **Implementation notes:** Same file and test file as U1 (ADR-001). Every table value must pass U1's `isIngredientId()`. Deterministic, sorted, de-duplicated output (NFR2). Test-first, as for U1.

## Cross-unit constraints

- Both units write `lib/ingredientMap.ts` and `__tests__/ingredientMap.test.ts`, so they are never built at the same time.
- `npm test && npm run lint && npm run build` must pass after each unit (NFR4).
- No new dependencies (NFR1).
