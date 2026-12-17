# Build instructions — Report color-token fix

## Prerequisites

- Node 22 or newer and `npm install` (no dependency was added).
- No environment variable is needed: the change only swaps Tailwind colour classes for brand tokens.

Inputs: `code-generation-plan.md`, `unit-test-instructions.md` (the unit-scoped test command) and `code-summary.md` (what was changed), all in `construction/code-generation/`.

## Build commands

Run from the workspace root:

```bash
npm test
npm run lint
npm run build
npx tsc --noEmit
```

## Build verification

- `npm test` exits 0 with every test passing, including `__tests__/brand-colors.test.ts` (8 tests).
- `npm run lint` exits 0 with no errors (12 warnings existed before this work).
- `npm run build` exits 0.
- `npx tsc --noEmit` prints nothing.

## Manual check (not recorded as done)

Open `/report`, `/privacy`, `/about`, the site header and footer, and `/upload` in light and dark mode and confirm only colours changed, with no layout shift (plan Step 11, NFR1 and NFR2). This visual check was not recorded for this fix; see the limitations in `build-and-test-summary.md`.

## Troubleshooting

- A raw colour class comes back: `__tests__/brand-colors.test.ts` names the file and the class; replace it with the token in `app/globals.css` (`@theme inline`).
- A pill looks wrong in dark mode: check the token in `globals.css`; the brand tokens flip in the `prefers-color-scheme: dark` block.
