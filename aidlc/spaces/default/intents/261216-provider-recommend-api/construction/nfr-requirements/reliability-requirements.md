# Reliability Requirements — B4 recommend route and AI provider layer

Sources: `requirements.md` (NFR4, FR5.7, FR8) and the questions file. The promise is simple: with valid input, the user always gets products, even when every AI provider is down.

| ID | Requirement | Inherits | How it is checked |
|---|---|---|---|
| NFR4.1 | With a valid request, the route answers 200 with products whatever the providers do: no key, timeout, error status, unknown model name, invalid JSON, cut-off answer, refusal, over the daily cap, kill switch on. The sentences then come from the template. | NFR4 | One test per failure kind with fake providers, each expecting 200 and the same products. |
| NFR4.2 | Providers are tried in the fixed order Gemini, Groq, template, with no retry. A provider answer is a failure for the whole call when it is not valid JSON, is cut off (NFR4.6) or holds no valid sentence; the next provider is then tried. An answer with some valid sentences is used for those products, and the rest get template sentences without a second provider call, so the call count of NFR5.1 holds. | NFR4 | Tests with a provider that answers for all, some and none of the products. |
| NFR4.3 | An unexpected error inside the route answers 500 `internal_error` in the SPEC error format with a fixed message, and never leaks details. | NFR4 | A test forces an exception and checks the body. |
| NFR4.5 | Page copy for an empty step: the note reads "No safe product found for this step" (amendment A3 in the security document). The page keeps its retry state for server and network errors and sends the user to retake the photo on `invalid_analysis` (approved FR8.2). | NFR4 | Page logic tests with a fake `fetch`. |
| NFR4.6 | An answer that was cut off (the provider reports it stopped on the length limit) or that cannot be read as JSON counts as that provider failing, never as partial success. | NFR4 | Tests with a fake provider that reports a cut-off finish reason. |

Availability target: none beyond the above (no uptime figure; hosting is undecided).
