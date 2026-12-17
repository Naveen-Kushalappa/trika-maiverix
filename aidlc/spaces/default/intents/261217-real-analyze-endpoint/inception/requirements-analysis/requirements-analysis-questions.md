# Requirements Analysis Questions — A3, A4 and A5: real skin analysis, summary and retake flow

Context: today `POST /api/analyze` returns a fixed fake result for every photo (a stub). This work replaces it with a real vision-model call on the uploaded photo (A3), adds the 2 to 4 sentence summary (A4), and makes the upload page handle an unusable photo and API errors properly (A5). The result must match the frozen SPEC §8 contract and arrive in under 20 seconds. B4's provider layer (Gemini first, Groq second) is reused and gets image support. Four points are not settled by the spec or the code scan.

## Q1. [Product] Which AI providers may receive the user's photo?

Why it matters: the photo is the most sensitive thing the app handles. The consent page tells users it is "not stored" and "not used to train AI models", so every provider that sees a photo must keep that promise. Your Gemini account is on the paid tier.

- A. Gemini first, Groq as the fallback if Gemini fails or times out (two providers can see a photo; the live check must confirm the Groq model accepts images, and if it does not, Gemini is used alone)
- B. Gemini only (one provider sees photos; if it fails the user gets a friendly "try again" message)
- C. Groq only
- X. Other (please specify)

[Answer]: A

## Q2. [Product] How is the summary (A4) written?

Why it matters: PLAN says the summary comes "from the structured result only", so it can never mention something the structured result does not contain.

- A. A second, text-only AI call after the analysis, given only the structured result (skin type, concerns, flags), and checked by the same safety checks as the product sentences; if it fails, a plain template summary is used. Adds about 1 to 3 seconds
- B. The summary is requested in the same photo call and then checked by code (cheaper and faster, but the model has seen the photo, so it may mention things that are not in the structured result)
- C. No AI summary: always the plain template summary built from the structured result
- X. Other (please specify)

[Answer]: B

## Q3. [Product] What happens after an API error, so the user can try again?

Why it matters: today the consent is cleared before the photo is sent, so after any API error "Try again" sends the user back to the consent page. The rule "agree again for each new photo" is a privacy choice.

- A. Keep the consent until the analysis succeeds or the user chooses another photo, so "Try again" resends the same photo at once; consent is cleared after a successful result (recommended)
- B. Keep today's behaviour: consent is cleared before sending, and any retry goes back through the consent page
- X. Other (please specify)

[Answer]: A

## Q4. [Developer] How should the daily call cap work for photo analysis?

Why it matters: a photo call costs more than a product-sentence call, and a demo day could use many. B4 has a daily cap of 300 calls (`LLM_DAILY_CALL_CAP`) and a kill switch (`LLM_DISABLED=1`).

- A. A separate cap for photo analysis, default 150 per day (`LLM_ANALYZE_DAILY_CAP`), so it cannot use up the recommendation calls; the kill switch turns off both (recommended)
- B. Share the one existing cap of 300 between both routes
- C. No cap on photo analysis (only the Google spend cap limits it)
- X. Other (please specify)

[Answer]: A
