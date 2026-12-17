# Build instructions — Allergies and edit on the report page

## Prerequisites

- Node 22 or newer and `npm install` (no new dependency was added).
- No new environment variable. The edits live in the browser session; the route reads the allergies from the request body. The provider keys are used as before and only on the server.

## Build commands

Run from the workspace root:

```bash
npm test
npm run lint
npm run build
npx tsc --noEmit
```

## Build verification

- `npm test` exits 0 with every test passing, including `__tests__/userEdits.test.ts` and the allergy cases in the recommend, input, client and service tests.
- `npm run lint` exits 0 with no errors (12 warnings existed before this work).
- `npm run build` exits 0.
- `npx tsc --noEmit` prints nothing.
- `grep -rl "GEMINI_API_KEY\|GROQ_API_KEY\|generativelanguage\|api.groq.com" .next/static` finds nothing.

## Manual check

Save an analysis in the browser (`sessionStorage` key `df_analysis`), open `/report`, press "Edit details and allergies", choose another skin type, untick a concern, tick two allergies and save: the report shows the edited skin type, the allergy pills and no removed concern. Open `/recommendations`: no product has a flagged ingredient and the products fit the chosen skin type.

## Troubleshooting

- No edit button: it shows only when the report has an AI result (`df_analysis`).
- Edits missing on the recommendations page: they are removed whenever a new analysis is stored, by design.
- A flagged ingredient seems to leave a step empty: with a closed catalogue a step can have no safe product; the page then says so.
