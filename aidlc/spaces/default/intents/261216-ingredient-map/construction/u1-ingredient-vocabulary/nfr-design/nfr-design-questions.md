# NFR Design Questions — u1-ingredient-vocabulary

This Unit is a pure library with no server, storage or network, so the resilience, scale and monitoring patterns do not apply. One design point is open: the review of the NFR requirements found that a plain-object synonym table would let a name such as `constructor` or `__proto__` resolve to something inherited instead of an ingredient ID.

## Q1. [Developer] How should the synonym table be held so odd names cannot hit inherited properties?

- A. A `Map` (lookups by `.get()` only reach entries that were added)
- B. A plain object created with no prototype, read only through an own-property check
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
