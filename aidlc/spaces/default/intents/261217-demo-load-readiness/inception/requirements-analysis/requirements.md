# Requirements — Demo load readiness (about 50 users at once)

## Sources

- [desc] Initial description: about 50 people use the app at the same time during the demo and the load must not break it; Gemini carries the load and Groq (about 10 requests per minute) is only a backup; if both AI providers fail on the photo analysis, the browser-side MediaPipe analysis takes over; set the Vercel function limits, review the caps, degrade gracefully, and write a load test script.
- [scope] Workflow-selected scope: express.
- Measurements taken in this session (five real calls each, with the recommend route's own request): Gemini 2.0 to 3.7 s (median about 2.4 s) against the current 2.5 s limit, so about half the calls time out and Groq answers; Groq 0.4 to 0.7 s.
- SPEC.md §7 and §13 (analysis under 20 s, recommendations under 5 s), §11; `lib/recommendService.ts` (limits, deadline 4.5 s), `lib/analyzeService.ts` (deadline 18 s), `lib/llm/config.ts` (caps), `lib/llm/budget.ts`, `lib/analyzeOutcome.ts`, `lib/browserAnalysis.ts` and `app/upload/page.tsx` as they are on `main` (the code knowledge base).
- Project rules: never change SPEC §8; photos are never stored; provider keys server-only; no analytics; no new dependency; never push to `main`.
- [assumption] The app is deployed on Vercel. Its plan is not known, so the time limits chosen stay within the lowest plan's maximum (60 s).
- [assumption] Caps and rate counters live in memory per server instance (Vercel starts many instances under load), so a cap is a best-effort guard per instance, not one shared total; the Google spend cap is the hard backstop.

## Intent Analysis

With about 50 users at once, three things can go wrong: Gemini is cut off too early so most answers come from Groq, which allows only about 10 requests a minute and will refuse the rest; a slow photo analysis is killed by the host's default function time limit; or a provider failure shows the user an error screen. This work gives Gemini enough time, keeps Groq as the backup only, lets the browser-side analysis cover a failed photo analysis so the user always gets a report, sets explicit function time limits, raises the daily caps to a level that suits a demo, and adds a load test script so the result is measured and not guessed.

Type: configuration, one fallback in the upload flow, and a script. Complexity: standard. Depth: Minimal (express plan).

## Functional Requirements

### FR1 Recommendations: Gemini first, with enough time

- **FR1.1** Gemini gets up to 5.8 s on the recommend route (it was 2.5 s). The route's whole deadline is 6.5 s (it was 4.5 s). *Amended after the load run, see "Amendments after the load run".*
- **FR1.2** Groq is tried only after Gemini failed or ran out of time, and gets the time that is left (at least 0.5 s, at most 1.5 s), as before.
- **FR1.3** When both fail, or the AI is off or capped, the route still answers 200 with a template sentence for every product (unchanged).
- **FR1.4** An immediate Gemini failure (a rate-limit or server error answer) moves on to Groq at once and does not wait out the 3.8 s.

### FR2 Photo analysis: the browser analysis is the last backup

- **FR2.1** When `POST /api/analyze` fails in a way that is not about the photo (HTTP 429 or any 5xx, a network failure, a timeout, or an unreadable answer) and the browser-side analysis exists and can be converted to the SPEC §8 shape, the upload page stores that analysis and goes to the report, with no error screen and no retry.
- **FR2.2** An error about the photo itself (HTTP 400 `invalid_photo`, HTTP 413) and an unusable-photo answer (the retake message) keep their current behaviour: the user is told and nothing is substituted.
- **FR2.3** When there is no usable browser analysis, the current retry message is shown as today.
- **FR2.4** The choice is a pure function of the response (or its absence), so it is tested without a browser.
- **FR2.5** The browser fallback never makes a request to any AI provider and carries no summary.

### FR3 Function time limits

- **FR3.1** `POST /api/analyze` declares a maximum duration of 30 s (its own deadline is 18 s) and `POST /api/recommend` declares 10 s (its deadline is 6.5 s), so the host's default limit cannot cut a request off.

### FR4 Caps for the demo

- **FR4.1** The default daily call cap of the recommend route goes from 300 to 1,000 and that of the photo analysis from 150 to 400. Both stay tunable through the existing environment variables.
- **FR4.2** When a cap is reached the app degrades and does not fail: recommendations use template sentences and a photo analysis uses the browser fallback (FR2.1).

### FR5 Load test

- **FR5.1** A script `scripts/load-test.mjs` takes a base URL, a number of users (default 50) and a route (`recommend`, `analyze` or `both`), sends that many requests at the same moment, and prints the count of each HTTP status and the fastest, median, 95th-percentile and slowest time.
- **FR5.2** Every recommend request uses a different analysis, so the answer cache cannot hide the cost; the analyze requests use one sample photo from the repository.
- **FR5.3** The script exits with an error when any request ends in a 5xx or the 95th-percentile time is over the target (7 s for recommendations after the amendment, 20 s for analysis), so it can gate a demo.
- **FR5.4** The script uses only Node built-ins, reads no key and prints no key.
- **FR5.5** The run against a local production build is recorded in the Build and Test results; a run against the deployed site is done by the owner with the same script.

### FR6 Documentation

- **FR6.1** The README says what the limits and caps are, that counters are per server instance, how to run the load test, and the checklist for the demo (Google spend cap, keys on Vercel, `LLM_DISABLED` as the kill switch). SPEC §15 gets one row; §8 is not touched.

## Amendments after the load run

A run of 50 simultaneous users against a local production build (with real keys) showed that Gemini slows down under load (median 3.2 s, 90th percentile 7.7 s for 50 calls at once), so 3.8 s left about a third of the recommendations with template sentences, and 5 of 50 photo analyses ended in a 503 because Gemini failed and Groq refused. The owner decided (message 7ee209d7): do the extra Gemini attempt (FR2.6) and a longer recommendation window (FR1.1), "6 seconds is fine, as long as it is not stuck for a really long time".

- **FR1.5** Recommendation window: the route's whole deadline is 6.5 s; Gemini gets up to 5.8 s and Groq, if Gemini failed, the time left (at least 0.5 s, at most 1.5 s). This is a deliberate step over the SPEC §7 target of under 5 s, accepted by the owner for the demo. The page shows its loading text while it waits and the longest wait is 6.5 s.
- **FR2.6** Photo analysis: when Gemini failed (a timeout, an unreadable or invalid answer, or an error) and Groq then also failed, the route makes one more Gemini attempt, if at least 6 s of the 18 s deadline remain. That is at most three provider calls per photo, and the retry counts against the daily cap like any call. An answer that says the photo is unusable is an answer, not a failure, and is never retried.
- **FR5.6** The load test's target for the recommend route is 7 s (it was 5 s): the route's 6.5 s deadline plus 0.5 s of network and server overhead as the client measures it. (First set to 6.5 s, which a run at the deadline missed by 109 ms.)

## Non-Functional Requirements

- **NFR1** No new dependency, no new environment variable, SPEC §8 and the route responses unchanged.
- **NFR2** A provider failure never shows the user a bare error when a backup exists: recommendations always answer 200, and a failed photo analysis is covered by the browser analysis when one exists.
- **NFR3** The pure logic (the fallback choice, the limits) has `node:test` tests, and the existing provider tests keep passing with the new limits.
- **NFR4** Provider keys stay server-only; the load script and the fallback add nothing to the client bundle that names a key or a provider host.

## Constraints

- Groq allows about 10 requests a minute and is not relied on for load: it is only a backup and its refusal is handled as any other failure.
- The load test spends real provider calls when it runs against a server that has keys; a run of 50 recommendation calls and 50 analysis calls is a few hundred thousand tokens at most, well inside the Google spend cap.

## Assumptions

- 50 users means about 50 photo analyses and a few recommendation calls each (the first load, a budget tab, an edit), so about 50 and 200 calls; the new caps leave room for several times that on one instance.
- Gemini's own rate limit for the paid tier is high enough for 50 concurrent calls; the load test shows whether it is, and a refusal is handled by the backups.

## Out of scope

- A shared counter across instances (Redis or a database), queueing, a per-IP limit, changing which model is used, and any change to the product matching.

## Assumptions & Open Questions

None.
