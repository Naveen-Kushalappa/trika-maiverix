# Requirements Analysis Questions — B4 recommend route and AI provider layer

Context: `POST /api/recommend` takes the user's analysis (SPEC §8) and a budget choice, picks products with the merged deterministic functions (B3), then asks an AI model to write one or two sentences per chosen product ("why this suits you", US-6 AC5). Gemini is the primary AI provider and Groq (`qwen/qwen3.8-27b`) the fallback, and a plain template sentence is the last resort. The total time budget is 5 seconds (SPEC §12). Seven points are not settled by the spec or the earlier answers.

## Q1. [Product] What may the AI see when it writes the "why" sentences?

Why it matters: the text goes to a third party, so we send as little as we can. The photo itself is never sent to this route.

- A. Only each chosen product's name, brand, step and key ingredients, plus the user's skin type, their concern names with severity, and the sensitivity flags
- B. The same, plus the analysis summary text and the face zones (for example "left cheek")
- C. Only the product data, with no information about the user (a generic sentence per product)
- X. Other (please specify)

[Answer]: B

## Q2. [Product] Should the response carry the `outside_budget` flag that the matching functions already compute?

Why it matters: SPEC §11 lists `{ products: [{ ...catalogueItem, why }] }` and no flag. When no product exists in the chosen budget, the matching functions fall back to another tier and mark it, so the page can say "nearest price band". The §8 analysis contract is frozen; §11 is not.

- A. Yes: add `outside_budget: boolean` to each product (a small additive change to the §11 response, and one line in SPEC §11)
- B. No: keep §11 exactly as written; the page works it out by comparing each product's tier with the chosen budget
- X. Other (please specify)

[Answer]: A

## Q3. [Product] What should the route do with an analysis it cannot use?

Why it matters: the upload page saves the analysis even when the photo was unusable, so `skin_type` can be `null` and `concerns` can be empty.

- A. Reject a missing or unknown skin type with a 400 error in the SPEC error format; an analysis with no concerns is still valid and gets a basic routine (cleanser, moisturiser, sunscreen)
- B. Reject both a missing skin type and an empty concern list with a 400 error
- C. Never reject: fall back to a normal-skin, no-concern routine
- X. Other (please specify)

[Answer]: A

## Q4. [Developer] How should the 5-second budget be split between the AI providers?

Why it matters: a slow provider must not make the page wait. If both fail or run out of time, the template sentence is used, so the user always gets products.

- A. Gemini gets 2.5 seconds; if it fails or times out, Groq gets up to 1.5 seconds; then the template sentence. One call per provider, no retries
- B. Gemini gets 3 seconds, then straight to the template sentence (Groq is kept only for the photo analysis later)
- C. Call Gemini and Groq at the same time and use whichever answers first (faster, but both are billed)
- X. Other (please specify)

[Answer]: A

## Q5. [Developer] What should happen when the explanation guard (B6) finds a sentence that names an ingredient the product does not contain?

Why it matters: the guard only checks the text. The rule needs to say what replaces a bad sentence.

- A. Replace that product's sentence with the template sentence and keep the product and the other sentences
- B. Ask the AI once more for that product, then use the template sentence if it fails again (a second call costs more and takes longer)
- C. Drop the product from the result
- X. Other (please specify)

[Answer]: A

## Q6. [Developer] Which cost and abuse protections should the route have?

Why it matters: your Gemini credit is ₹500 with a ₹300 monthly cap, and the public demo URL could be hit by a bot. Counters kept in the server's memory work per running instance, so on a serverless host they are a best-effort guard, not a hard limit; the real hard limit is the prepaid balance.

- A. All three: a per-IP rate limit (10 requests a minute), a daily cap on AI calls set by an environment variable (default 300), and a kill-switch environment variable that sends everything straight to the template sentences. Over any limit, the user still gets products with template sentences
- B. Only the daily cap and the kill switch
- C. Only the kill switch
- X. Other (please specify)

[Answer]: A

## Q7. [Developer] Which Gemini model should be the default, and how is it chosen?

Why it matters: model names change often and prices differ. The model names are read from environment variables so they can change without a code change, but there must be a working default for the tests and the first run.

- A. Default `gemini-2.5-flash` (the cheapest of the models in our estimate), changeable with `GEMINI_MODEL`; Groq defaults to `qwen/qwen3.8-27b`, changeable with `GROQ_MODEL`
- B. No default: the route refuses to call a provider until the model name is set in the environment, so you choose it explicitly
- X. Other (please specify, for example another model name)

[Answer]: X. gemini-3.8-flash is the default, changeable with GEMINI_MODEL; Groq defaults to qwen/qwen3.8-27b, changeable with GROQ_MODEL (the person asked for a lookup first: gemini-2.5-flash is reported shut down on 1 December 2026, and Google lists gemini-3.8-flash as the current stable Flash model)
