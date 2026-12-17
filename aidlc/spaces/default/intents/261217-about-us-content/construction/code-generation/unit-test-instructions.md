# Unit Test Instructions: About Us Content

## Setup

Node's built-in `node:test` and `node:assert/strict`. Nothing to install or configure. `scripts/run-tests.mjs` adds the TypeScript flag only on Node versions that still accept it.

## Run this work's tests

```bash
node scripts/run-tests.mjs __tests__/pages.test.ts
```

## Tests

In `__tests__/pages.test.ts`, replacing "About Us names the maker and invents no contact details (FR3.2)":

1. **About Us shows the supplied copy.** `PAGES.about.title` is "About Us"; `intro` equals the supplied intro; `sections` deep-equals the five headings in order with their exact paragraphs (three under "What DailyFace does"). The expected text is written out in the test, not read from `lib/pages.ts`.
2. **About Us invents no contact details and drops the old draft text.** The page text has no `@`, no run of three digits, and no "Contact details will be added".

The other tests in the file stay as they are; they cover the other four pages (NFR1).

## Coverage

No minimum (team decision). One check per requirement.

## Mocks and test data

None. The module is plain data.
