# Observability Design — B4 recommend route and AI provider layer

Sources: `observability-requirements.md` (NFR3.5, NFR3.8, NFR5.10) and amendment A4.

## One logger, a closed set of fields

`deps.log` takes a typed object `{ source, outcome, ms }` for a summary line and `{ provider, outcome, ms }` for a failed attempt, where `source`, `provider` and `outcome` are string-literal unions (sources `gemini`, `groq`, `template`, `cache`, `none`; outcomes `ok`, `timeout`, `error`, `cache`, `disabled`, `capped`). Because the type has no other field, a caller cannot add user data without a type error. The default logger writes the object as one JSON line with `console.log`. (NFR3.5, NFR5.10)

## Lines per request

| Case | Lines |
|---|---|
| Gemini answers well | 1 summary: source `gemini`, outcome `ok` |
| Gemini times out, Groq answers | 1 failed-attempt line (gemini, `timeout`) + 1 summary: source `groq`, outcome `ok` |
| Both fail | 2 failed-attempt lines + 1 summary: source `template`, outcome `error` |
| Kill switch on | 1 summary: source `template`, outcome `disabled` |
| Daily cap reached | 1 summary: source `template`, outcome `capped` |
| Cache hit | 1 summary: source `cache`, outcome `cache` |
| Bug inside the route | 1 summary: source `none`, outcome `error`, and a 500 answer |
| A refused request (bad JSON, bad input, too large) | none |

## No IP, no user data (NFR3.8)

The route and service never read `x-forwarded-for`, `x-real-ip` or the request's address. A test builds a request carrying those headers and checks neither the response nor any log line contains their values. The host's own request logs may record IP addresses and decide how long they are kept; the README's environment note says so.

## Counting fallbacks

The count of summary lines with source `template` against all summary lines is the fallback rate, readable from the host's log search. No metrics service is added.
