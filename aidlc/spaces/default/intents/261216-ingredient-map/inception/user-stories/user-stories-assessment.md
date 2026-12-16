# User Stories Assessment — Concern-to-ingredient map (B2)

- **Decision:** Skip
- **Rationale:** B2 is one internal TypeScript module (`lib/ingredientMap.ts`) with no screen, no API route and no end-user interaction. Its only consumers are other developers' code: the matching functions (B3) and the catalogue validator (B1). The user-facing story it serves, US-6 (product recommendations), already exists in SPEC.md §6 and belongs to B3/B4/C3.
- **Factors considered:**
  - Project type: brownfield, single-module addition.
  - User-facing scope: none; one developer-facing API (`lookFor`, `avoid`, name lookup, `isIngredientId`).
  - Complexity: the business logic is table-driven and is already fully specified in requirements.md as FR1–FR8 with Given/When/Then-style examples (FR5.2, FR6.3, FR7.2).
  - Personas: one indirect persona (Priya, SPEC §4), already captured in the intent statement.
- **Alternative coverage:** requirements.md (FR1–FR8, NFR1–NFR5) and its `traceability.json` carry stable IDs that Code Generation and Build and Test trace to directly. Writing stories would restate the same rules with no new acceptance criteria.
