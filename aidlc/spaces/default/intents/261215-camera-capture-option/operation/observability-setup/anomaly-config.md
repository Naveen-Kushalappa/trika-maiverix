# Anomaly Detection Configuration — camera-capture-option

## Decision

No automated anomaly detection is configured — there's no metrics pipeline to run it against (no CloudWatch, no APM). Manual monitoring per `alarms.md` is the verification path at this scope.

Not applicable at this scope; revisit if a monitoring platform with metrics history (CloudWatch, Datadog, etc.) is adopted.
