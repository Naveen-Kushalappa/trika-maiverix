# Observability Requirements — B4 recommend route and AI provider layer

Sources: `requirements.md` (NFR3, FR7.1, FR7.3). The aim is to see how often the AI path fails over to the template, without logging anything about a user.

| ID | Requirement | Inherits | How it is checked |
|---|---|---|---|
| NFR3.5 | Each route call writes one summary log line with only: the source of the sentences (`gemini`, `groq`, `template`, `cache`, or `none` for a call that ended in `internal_error`), the outcome class (`ok`, `timeout`, `error`, `cache`, `disabled`, `capped`) and the time taken in milliseconds. This includes the 500 path. Nothing else: no body, analysis, prompt, answer, IP address, key or product IDs. | NFR3 | A test captures the log output of every kind of request and checks each line against the allowed fields and values. |
| NFR5.10 | A failed provider attempt writes one extra line with the provider name, the outcome class and the time, so a rise in fallbacks can be counted from the host's logs. A route call therefore writes one summary line plus at most one line per failed attempt. | NFR5 | The same capture test, with failing fake providers. |
| NFR3.8 | The route reads no IP address and logs none. The host's own request logs may record client IPs; their retention is the host's setting and is noted in the README's environment note. | NFR3 | A test checks that the route never reads the forwarding headers; the README note is checked in review. |

Not required: metrics, tracing, dashboards, alerting or error-reporting services. The host's own request logs are enough for a demo.
