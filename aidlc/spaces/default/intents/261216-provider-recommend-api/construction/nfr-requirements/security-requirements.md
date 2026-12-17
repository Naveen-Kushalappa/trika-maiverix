# Security Requirements — B4 recommend route and AI provider layer

Sources: `requirements.md` (NFR2, NFR3, FR2, FR4, FR5.3, FR7), SPEC §12 and test T8, and the questions file (Q1, Q2). The route accepts JSON from the browser and sends a limited set of fields to two third-party AI providers.

## Amendments to the approved requirements

The owner's answers during this stage change three points of the approved `requirements.md`. The approved file is left as it is; these amendments are the record, and they apply from here on.

| # | Approved text | Amendment | Why |
|---|---|---|---|
| A1 | Out of Scope: "caching" | A small in-memory cache of AI-written sentences is in scope, with the rules in NFR5.6, NFR5.11 and NFR5.12. | Answer Q2: tapping the budget choices sends 2 to 4 requests a visit. |
| A2 | FR7.1 "nothing from a request is stored or logged"; NFR3 "nothing is persisted" | "Stored" and "persisted" mean written to disk, a database or a log. The cache and the daily counter live only in the server process's memory, hold no analysis text, no IP address and no photo, and are never logged. | Makes the cache consistent with the privacy rule instead of silently breaking it. |
| A3 | FR8.3 "the 'no product' note for an empty step stays as it is" | The note reads "No safe product found for this step" (NFR4.5). | The owner approved the review fix R-10: after B3's cross-tier fallback, an empty step means no safe product exists, so blaming the budget would be wrong. |

## Secrets and keys (NFR2)

| ID | Requirement | Inherits | How it is checked |
|---|---|---|---|
| NFR2.1 | The keys `GEMINI_API_KEY` and `GROQ_API_KEY` are read from environment variables in one server-only configuration function of the provider layer, and the rest of the code receives them only through that function. | NFR2 | A test checks the function's behaviour (key present, absent, empty); that nothing else reads the keys is checked in code review. |
| NFR2.2 | No environment variable that holds a key starts with `NEXT_PUBLIC_`. No client component (a file starting with `'use client'`) imports the provider layer, directly or through files it imports. | NFR2 | A static test follows the relative and `@/` imports of every client component and fails if any path reaches the provider layer. |
| NFR2.3 | A key never appears in a response, a log line, an error message, a test or the repository. | NFR2 | Tests make fake providers fail with a key in the error text and check it is in neither the response nor the log. |
| NFR2.4 | The Gemini key is sent in a request header, never in the URL query, so it cannot reach host or proxy logs. The Groq key is sent in an `Authorization` header. | NFR2 | A test reads the request a fake `fetch` receives. |
| NFR2.5 | `.env.example` holds only variable names with empty values. `.env*` files stay git-ignored (already true). Test T8 (no key visible in the browser tools) is checked by hand once on the built app before the demo. | NFR2 | A static test reads `.env.example` and rejects any non-empty value; T8 is manual and recorded in the build summary. |

## Data sent to providers and kept (NFR3)

| ID | Requirement | Inherits | How it is checked |
|---|---|---|---|
| NFR3.1 | Only these fields go to a provider: per chosen product its `id` (as key), name, brand, step and key ingredients; from the analysis the skin type, concern names, severities and zones, the sensitivity flags and the cleaned summary. | NFR3 | A test captures the fake provider's request and compares its fields with this list. |
| NFR3.2 | The summary is cut to 500 characters, zones are limited to the SPEC §8 codes, and the summary is placed inside marked delimiters as untrusted text. | NFR3 | Tests with a long summary, unknown zones and an instruction-like summary. |
| NFR3.3 | Nothing is written to disk or a database. The new modules import no file-system, child-process, database or storage module. The photo never reaches the route. | NFR3 | A test lists the imports of the new modules and fails on any `node:fs`, `node:child_process`, database or storage import. |
| NFR3.4 | The cache and the counter follow amendment A2: process memory only, no analysis text, no IP address, never logged. | NFR3 | Tests check what an entry holds and that the log lines carry none of it. |
| NFR3.6 | The request body is read with a 32 KB limit measured on the bytes actually read; reading stops at the limit and the request is refused with `payload_too_large`. | NFR3 | Tests with a body just under and over the limit, with and without a `Content-Length` header. |
| NFR3.7 | Each AI sentence is checked for medical claims and for other products' names and brands, matching whole words only, so "treatment" is not mistaken for "treat". The claim list includes the inflected forms: cure, cures, cured, curing, treat, treats, treated, treating, heal, heals, healed, healing, diagnose, diagnoses, diagnosed, diagnosis, eczema, rosacea, dermatitis, psoriasis, infection, prescription. The other-products check skips the product's own name and brand. An invented ingredient that appears in no catalogue entry is a known, accepted limit. | NFR3 | One test case for each rule: "treatment" passes, "treats" fails, the product's own brand passes, another product's name fails. |

## Input handling

- Unknown fields are ignored and never forwarded.
- Free text is never executed, never put in a URL and never used to build a file path.
- Errors never echo user data or provider text. The status and code come from a fixed list.
