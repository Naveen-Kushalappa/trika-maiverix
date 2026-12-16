# Components — Concern-to-ingredient map (B2)

Derived from `inception/requirements-analysis/requirements.md` (FR1–FR8, NFR1–NFR5), the brownfield `codekb/trika-maiverix/architecture.md` and `component-inventory.md` (existing `lib/` helpers: cameraCapture, faceCheck, resizeImage, qualityMessages; planned recommendation layer), and `inception/practices-discovery/team-practices.md` (pure `lib/` modules, named exports, exhaustive `Record<Union, T>` maps). No user stories were produced for this work, so the traceability below maps requirements directly.

```yaml
components:
  - name: IngredientMap
    summary: Shared ingredient vocabulary and the SPEC §8 concern-to-ingredient look-for/avoid map, as one pure lib module.
    behaviour: >
      Defines the 34 canonical ingredient IDs of ingredient_guide.json and the nine SPEC §8 concern types.
      Holds one look-for and one avoid list per concern, copied from ingredients.json and the guide's ratings,
      with adapalene and hydroquinone excluded from every look-for list. lookFor(concerns) returns the sorted,
      de-duplicated union of look-for IDs minus the same concerns' avoid IDs (avoid wins). avoid(concerns, flags)
      returns the sorted, de-duplicated union of avoid IDs plus fragrance when flags contain redness or irritation.
      Name lookup normalises case, spacing, punctuation and bracketed notes, checks an explicit synonym table, and
      otherwise returns a best-guess snake_case string; isIngredientId() tells canonical IDs apart. No I/O, no network,
      no AI calls, no side effects at import. Marked unreviewed until the BA/HR/PM owners verify the lists.
    responsibilities:
      - Canonical ingredient ID list and type (FR1)
      - SPEC §8 concern type and list (FR2)
      - Per-concern look-for and avoid tables (FR3, FR4)
      - lookFor() and avoid() (FR5, FR6)
      - Name-to-ID lookup with synonym table, and isIngredientId() (FR7)
      - Unreviewed marker naming the sources (FR8)
    depends_on: []
    dependents: []
    external_dependencies: []
    entities:
      - name: Ingredient
        identifier: id
        attributes: [id, displayName, synonyms]
      - name: Concern
        identifier: type
        attributes: [type, lookFor, avoid]
        references:
          - entity: Ingredient
            owned_by: IngredientMap
            relationship: each Concern's lookFor and avoid lists name canonical Ingredients by id
```

`dependents` is empty in the catalogue because the modules that will call it, the matching functions (B3) and the catalogue validator (B1), do not exist in this codebase yet. They are other tasks' components, listed below for context only.

## Component Diagram

```mermaid
graph LR
  B3["B3 matching functions (future, other task)"] -->|lookFor / avoid| IngredientMap["IngredientMap (lib/ingredientMap.ts)"]
  B1["B1 catalogue validator (future, other task)"] -->|INGREDIENT_IDS / isIngredientId| IngredientMap
```
<!-- Text fallback: IngredientMap is a standalone lib module. In future, the B3 matching functions will call lookFor and avoid, and the B1 catalogue validator will use the canonical ID list and isIngredientId. Neither caller exists yet. -->

## Component Summary

| Component | Purpose | Depends On | Dependents | Entities Owned |
|---|---|---|---|---|
| IngredientMap | Ingredient vocabulary plus the concern look-for/avoid map | — | — (B3 and B1 later) | Ingredient, Concern |

## Entity Ownership

| Entity | Owning Component | Identifier | Attributes | References |
|---|---|---|---|---|
| Ingredient | IngredientMap | id | id, displayName, synonyms | — |
| Concern | IngredientMap | type | type, lookFor, avoid | Ingredient (by id, in lookFor and avoid) |

## External Dependencies

| Component | Dependency | Kind | Purpose |
|---|---|---|---|
| IngredientMap | — | — | None at runtime. The data is copied from ingredient_guide.json v2.0 and ingredients.json, which are not in the repository (requirements, assumption A1) |

## Rationale

| Component | Why it is a separate building block |
|---|---|
| IngredientMap | Distinct concern from the existing `lib/` helpers (which handle photos and messages); distinct change rate (changes when the dermatology lists are reviewed); distinct data ownership (it is the single owner of ingredient IDs that the catalogue and the matching rules must share). |

**Decomposition chosen:** one module holding both the vocabulary and the concern map (domain-design Q1 A).

**Alternatives Rejected:** two modules, `lib/ingredients.ts` for the vocabulary and `lib/ingredientMap.ts` for the concern map. It would let B1 depend on the vocabulary alone and separate two change reasons (new spellings vs. dermatology review), but it adds a file and a test file for no current caller. It stays easy to split later, because the vocabulary has no dependency on the concern map. See ADR-001 in `decisions.md`.
