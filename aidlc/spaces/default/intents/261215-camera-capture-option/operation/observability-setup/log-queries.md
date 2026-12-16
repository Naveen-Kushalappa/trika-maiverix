# Log Queries — camera-capture-option

## Platform reality

No CloudWatch Logs Insights — logs live in the Vercel dashboard's real-time Logs tab, which has no saved-query feature on the current plan.

## What to search for manually

| Looking for | Filter text in Vercel Logs |
|--------------|------------------------------|
| Any runtime error | `error` |
| Camera permission/capture issues | `camera` or `getUserMedia` |
| Upload flow issues | `upload` or `face-check` |

No log aggregation or retention policy is configured beyond Vercel's default retention for the plan in use.
