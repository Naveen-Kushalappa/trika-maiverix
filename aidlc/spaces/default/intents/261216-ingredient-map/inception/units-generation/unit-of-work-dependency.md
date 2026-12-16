# Unit Dependencies — Concern-to-ingredient map (B2)

Built from `inception/domain-design/components.md` and `decisions.md` (ADR-001: one module) and `inception/requirements-analysis/requirements.md`.

## Dependency DAG

- `u2-concern-map` depends on `u1-ingredient-vocabulary`: U2's tables are typed with U1's ingredient ID type, and U2's tests check every table value with U1's `isIngredientId()`.
- `u1-ingredient-vocabulary` depends on nothing.

```mermaid
graph LR
  U2["u2-concern-map"] -->|uses ingredient ID type and isIngredientId| U1["u1-ingredient-vocabulary"]
```
<!-- Text fallback: u2-concern-map depends on u1-ingredient-vocabulary; u1 has no dependencies. -->

## Integration points

| From | To | Kind | What crosses |
|---|---|---|---|
| U2 | U1 | shared code in the same module | the ingredient ID type and `isIngredientId()` |

## Parallel development opportunities

None. U2 needs U1's code to compile and test, and both units edit the same two files (ADR-001), so the only valid order is U1 then U2.

## Thin end-to-end slice

Not applicable: the team skips the separate slice for single-module tasks such as B2 (team practices, Walking Skeleton).

```yaml
units:
  - name: u1-ingredient-vocabulary
    kind: library
    depends_on: []
  - name: u2-concern-map
    kind: library
    depends_on: [u1-ingredient-vocabulary]
```
