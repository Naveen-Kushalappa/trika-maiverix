# NFR Design Questions — u2-concern-map

This Unit is a pure library with no server, storage or network, so resilience, scale and monitoring patterns do not apply. One design point is open: how results are sorted. All IDs are lower-case snake_case, so the two usual ways agree today, but they can differ if an ID with unusual characters is added later.

## Q1. [Developer] How should the returned ingredient IDs be sorted?

- A. Plain code-unit order (the default string sort, named once in the module so it cannot change); the same on every machine and every language setting
- B. Locale-aware order (`localeCompare`), which can differ between machines and languages
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
