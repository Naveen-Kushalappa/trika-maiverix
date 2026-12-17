# Red run — A3, A4 and A5 (plan steps 2 and 4)

Written before any implementation, as the Testing Contract asks for the pure rules modules.

## Setup

- The six new library modules existed only as placeholders (`export {}`): `lib/contract.ts`, `lib/analyzePrompt.ts`, `lib/analyzeSummary.ts`, `lib/analyzeUpload.ts`, `lib/analyzeService.ts`, `lib/analyzeOutcome.ts`.
- The six new test files imported them through a namespace import and read the functions from it, so that each test fails on its own instead of the whole file failing to load.
- The provider adapters, `lib/llm/config.ts` and `lib/recommendWhy.ts` were unchanged.

## Command

```
node scripts/run-tests.mjs __tests__/contract.test.ts __tests__/analyzePrompt.test.ts __tests__/analyzeSummary.test.ts __tests__/analyzeUpload.test.ts __tests__/analyzeService.test.ts __tests__/analyzeOutcome.test.ts __tests__/llmProviders.test.ts __tests__/recommendSecurity.test.ts __tests__/llmConfigBudgetCache.test.ts
```

## Result

- tests 114, pass 36, fail 78.
- All 74 tests of the six new files failed, each one on its own (`contract` 12, `analyzePrompt` 8, `analyzeSummary` 15, `analyzeUpload` 10, `analyzeService` 21, `analyzeOutcome` 8; the 36 passes are the unchanged B4 tests in the three edited files).
- Of the edited files, 4 new tests failed: the Gemini image/temperature test, the Groq image/temperature test, the `LLM_ANALYZE_DAILY_CAP` config test and the "upload page reaches no analysis server module" test.

First failing tests (the failure was a missing function on the placeholder module, for example `validateAnalysis is not a function`):

- `contract`: the SPEC section 8 example is valid and keeps the section 8 field order
- `contract`: the exported vocabularies are exactly the SPEC section 8 lists
- `analyzePrompt`: the system prompt names every SPEC section 8 value and asks for JSON only
- `analyzeSummary`: 2 to 4 sentence endings are accepted; 1 and 5 are rejected
- `analyzeUpload`: a JPEG and a PNG pass; the type is judged from the bytes
- `analyzeService`: a good Gemini answer gives 200 with the section 8 object plus summary
- `analyzeOutcome`: a usable photo: store the analysis and go to the report

Next: implement the modules until the same command passes, and replace the namespace imports with normal named imports.
