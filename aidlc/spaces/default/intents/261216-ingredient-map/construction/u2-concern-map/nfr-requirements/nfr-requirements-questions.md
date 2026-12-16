# NFR Requirements Questions — u2-concern-map

The requirements already fix purity, determinism, tests, build health and type safety (NFR1 to NFR5). The Unit has no server, storage or network. One point is open, raised by the functional design review: what `lookFor` and `avoid` do when a caller passes something that is not an array (for example `undefined` from a missing field in the analysis result). TypeScript rejects it at compile time, but B3 may feed it parsed model output.

## Q1. [Developer] What should `lookFor` and `avoid` do with a non-array argument at run time?

- A. Treat it as an empty list and return the normal result (no crash), and test it
- B. Rely on TypeScript only; no run-time guard
- X. Other (please specify)

[Answer]: A

## Consolidated Summary Confirmation

- Looks correct
- Request changes

[Answer]: Looks correct
