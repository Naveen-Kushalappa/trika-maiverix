# Integration test instructions — manual live check

The Node tests fake providers, fetch, clock and timers, so no key or network is used there. The checks below need the owner's keys and a real browser. They write nothing to the repository. Keys are `GEMINI_API_KEY` and `GROQ_API_KEY` in `.env.local`; never print them, never paste them into chat or a log.

Start: `npm run dev`, open `/upload` in a browser, accept consent.

| # | Check | Steps | Pass when |
|---|---|---|---|
| L1 | Good photo | Upload a clear front-face photo | `/report` shows the real summary (2 to 4 sentences) and concerns; `df_analysis` is stored |
| L2 | Unusable photo through the real model | Upload a dark or blurry photo | The upload page shows the retake message for the returned reason and "Choose another photo"; no report page; consent is cleared after the answer |
| L3 | Error and retry, AI off | Start the server with `LLM_DISABLED=1`, upload a good photo | A friendly "analysis unavailable" message and "Try again"; clicking it resends the same photo without the consent page; consent is not cleared |
| L4 | Timing | Time L1 in the browser Network tab, and once with one key removed | Success under 20 s; see `performance-test-instructions.md` |
| L5 | Summary quality | Repeat L1 with several different photos | Each summary states only what the structured result says; no medical-claim words |
| L6 | Groq as fallback | Remove `GEMINI_API_KEY`, upload a good photo | Valid result or a friendly error; note whether Groq mis-judges quality (it called one good photo `multiple_faces` earlier) |
| L7 | Report page | Compare the browser-side face analysis above the AI result with the AI result | Note disagreements; they are a known open item |

Before Groq is allowed to see real photos, read and record Groq's data-retention terms (NFR2.6). Confirm the provider spend cap on the Gemini account.

Record the outcome of each row in the PR description or the SPEC §15 row, not in this file.
