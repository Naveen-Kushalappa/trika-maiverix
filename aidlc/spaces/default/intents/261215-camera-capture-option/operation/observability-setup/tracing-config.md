# Tracing Configuration — camera-capture-option

## Decision

No distributed tracing (e.g. X-Ray) is configured. This app has no multi-service backend to trace across — the camera feature is entirely client-side (`getUserMedia`, canvas capture) feeding the existing single-request upload/analyse flow. There is nothing to trace a request across.

Not applicable at this scope; revisit if a backend service boundary is introduced.
