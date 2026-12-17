# Developer Scan — Privacy Policy Content & Page Styling (as-built)

**Conversation language:** English
**Scope**: retroactive documentation only. The Privacy Policy content and its page styling are already implemented, merged, and verified in `main`. This scan records the current as-built state for the audit trail; it proposes no changes. The full codebase KB already exists under `aidlc/spaces/default/codekb/trika-maiverix/` and is current — this document only covers the four areas below and does not re-derive the rest of the codebase.

## 1. `lib/pages.ts` — `privacy` entry and `PageSection`/`PageContent` types

File: `lib/pages.ts`

### Types (lines 8–25)
```ts
export interface PageSection {
  heading: string;
  body: string[];
  list?: 'bullets' | 'numbers';
  link?: { text: string; href: string };
  boldLead?: boolean;
  highlight?: boolean;
}

export interface PageContent {
  title: string;
  intro?: string;
  sections: PageSection[];
}
```
- `list` — renders `body` as a `<ul>`/`<ol>` instead of paragraphs (`'bullets'` or `'numbers'`).
- `link` — a single `{ text, href }` pair; the first occurrence of `text` inside any body line is swapped for a `<Link>`.
- `boldLead` — bullets only; bolds a short leading label (e.g. "Hosting:") at the start of each list item.
- `highlight` — renders the section as a boxed checkmark callout instead of the plain section wrapper; implies a list (checkmark bullets) regardless of the `list` field.

All four fields are optional and per-section — each of FAQ, About Us, Terms and Disclaimer uses none of `list`/`boldLead`/`highlight` except About Us's two `list` sections (plain bullets/numbers, no `boldLead` or `highlight`). Only Privacy uses `boldLead` and `highlight`.

### `privacy` entry (lines 167–258)
`PAGES.privacy` has:
- `title`: `'Privacy Policy'`
- `intro`: single paragraph stating last-updated date, operator (Trika Technologies), the site URL, and a one-line summary ("we use your face photo for one skin analysis, then discard it...").
- `sections`: 10 sections, in order:
  1. **Quick summary** — `highlight: true`, `body: [...CONSENT_NOTICE]` (spreads the consent array verbatim; see §3).
  2. **Information we collect** — `list: 'bullets'`, `boldLead: true`, 4 bullet lines (photo, technical data, messages, no-name/phone/account-details line).
  3. **How we use your photo** — `list: 'bullets'`, `boldLead: true`, 7 lines.
  4. **Your consent** — plain paragraph, no list/highlight/boldLead.
  5. **Service providers** — `list: 'bullets'`, `boldLead: true`, 4 lines (intro line, Hosting: Vercel, Image analysis: Google Gemini and Groq, no-share line).
  6. **Security** — plain paragraph.
  7. **Children** — plain paragraph (18+ policy, contact for concerns).
  8. **Your rights** — plain paragraph(s), cites India's DPDP Act 2023.
  9. **Grievance officer** — plain paragraph lines (Trika Technologies, support email, 30-day response, Data Protection Board of India).
  10. **Changes to this policy** — plain paragraph.
  11. **Contact** — plain paragraph.

(Section count is 11, not 10 — "Quick summary" plus 10 substantive sections.)

No section in `privacy` sets `link`.

## 2. `app/_components/ContentPage.tsx` — `Section`/`SectionBody`/`BodyText` rendering

File: `app/_components/ContentPage.tsx`

### `boldLeadLabel(text)` (lines 16–25)
Regex-matches a leading label of the form `^([A-Z][^.:]{0,38}[.:])\s+([\s\S]*)$` (a capitalized run up to 39 chars ending in `.` or `:`, then a space, then the rest). If matched, wraps the label in `<strong className="font-semibold text-foreground">` and returns `label + ' ' + rest`; otherwise returns the text unchanged. This only changes presentation — the stored string is never altered.

### `BodyText` (lines 29–54)
Takes `text`, optional `link`, optional `boldLead`. If `link` is present and its `text` is found inside `text`, it splits the string around the first match and renders the matched substring as a `<Link href={link.href}>` with underline styling; this takes precedence over `boldLead`. If no link match, falls back to `boldLeadLabel(text)` when `boldLead` is true, else the plain string.

### `SectionBody` (lines 60–100)
Destructures `{ body, link, list, boldLead, highlight }` from the section.
- **`highlight` branch** (lines 63–78): always renders a `<ul>` of `<li>` with a `✓` (`aria-hidden`, `text-brand` colored) span followed by `<BodyText text={text} link={link} />` — note `boldLead` is **not** passed through in the highlight branch, so highlighted body lines are never bold-lead-split even if `boldLead` were also set (Privacy's "Quick summary" section sets only `highlight: true`, not `boldLead`, so this is moot in practice).
- **`!list` branch** (lines 80–86): renders each body line as a plain `<p>`.
- **list branch** (lines 88–99): renders `<ol>` or `<ul>` (`list-decimal` / `list-disc`) and passes `boldLead` through to `BodyText` for each `<li>`.

### `Section` (lines 102–122)
If `section.highlight` is true, wraps the heading + `SectionBody` in a bordered, rounded, shadowed "callout" `<section>` (`rounded-2xl border border-surface-border bg-surface px-5 py-4 shadow-sm`). Otherwise uses the plain `<section>` wrapper (`flex max-w-3xl flex-col gap-3 pt-2 sm:pt-4`) used by every other page's sections.

### Confirmation: opt-in, no visual change to FAQ/About/Terms/Disclaimer
- `highlight` and `boldLead` are read only from each section's own flags (`section.highlight`, section's `boldLead` passed to `BodyText`); neither field is set on any FAQ, Terms, or Disclaimer section, and About Us's two `list` sections do not set `boldLead` or `highlight` either (confirmed in `lib/pages.ts`, §1 above).
- Since every other page's sections carry `highlight: undefined` and `boldLead: undefined`, `Section` always takes the plain-wrapper branch and `SectionBody` always takes the `!list` or plain-list branch with `boldLead` falsy — i.e., identical rendering to before these flags existed. Only Privacy's "Quick summary" section triggers the callout wrapper and checkmark list, and only Privacy's three `boldLead: true` sections trigger label-bolding.

## 3. `lib/consent.ts` — `CONSENT_NOTICE` and its use in Privacy

File: `lib/consent.ts`, lines 18–26:
```ts
export const CONSENT_NOTICE: readonly string[] = [
  'We use your face photo only to analyse your skin.',
  'Your photo is not stored. It is used for this one analysis and then discarded.',
  'Your photo is never shared publicly or with other users.',
  'Your photo is never used to train AI models.',
  'The result is cosmetic guidance, not medical advice.',
  'AI-generated results may not always be 100% accurate.',
  'You will be asked to agree again for each new photo.',
];
```
7 lines, `readonly string[]`, also used elsewhere by `giveConsent`/`hasConsent`/`clearConsent` (version-stamped consent storage helpers — out of scope for this scan beyond confirming `CONSENT_NOTICE` is the single source of truth for these strings).

Confirmed spread verbatim into Privacy's "Quick summary" section body: `lib/pages.ts` line 175, `body: [...CONSENT_NOTICE]` — a shallow spread of the same 7 strings, in the same order, into the `PageSection.body` array. No transformation or truncation is applied; the section's `highlight: true` flag (line 174) is what renders these as the checkmark callout list described in §2.

## 4. `__tests__/pages.test.ts` — FR3.5 test and current pass state

File: `__tests__/pages.test.ts`

### FR3.5 test (lines 106–111)
```ts
test('Privacy contains every consent notice line (FR3.5)', () => {
  const text = allText('privacy');
  for (const line of CONSENT_NOTICE) {
    assert.ok(text.includes(line), `Privacy missing: ${line}`);
  }
});
```
`allText('privacy')` (helper, lines 8–11) joins `PAGES.privacy.title`, `.intro`, and every section's `heading` + `body` lines with `\n`, then the test asserts each of the 7 `CONSENT_NOTICE` strings appears as a substring of that joined text.

Given §1 and §3 above — `PAGES.privacy` spreads `CONSENT_NOTICE` verbatim into the "Quick summary" section body, with no edits to the 7 strings — each line is present character-for-character in `allText('privacy')`, so this assertion holds against the current content.

There is a second Privacy-specific test adjacent to FR3.5 (lines 122–128, `'Privacy route is a server page that links to /consent and never clears consent (FR3.5)'`) that checks `app/privacy/page.tsx` has no `'use client'` directive, never imports `clearConsent`, imports `next/link`, and renders a `<Link href="/consent">`. This is a route-level check (not in this scan's named file list) but is tagged to the same FR3.5 and was read for context; it was not independently re-verified against `app/privacy/page.tsx` as that file is outside the four files this scan was scoped to.

### Verification of current pass state
Ran the project's test command from the repository root:
```
node --experimental-transform-types --test '__tests__/pages.test.ts'
```
Result: all 10 tests in the file pass, `# fail 0`, including:
```
# Subtest: Privacy contains every consent notice line (FR3.5)
ok 8 - Privacy contains every consent notice line (FR3.5)
```
and the adjacent route-level Privacy test:
```
# Subtest: Privacy route is a server page that links to /consent and never clears consent (FR3.5)
ok 10 - Privacy route is a server page that links to /consent and never clears consent (FR3.5)
```
Confirms the FR3.5 test still passes against the current, already-merged Privacy content.

## Out of scope (reference only)

The full codebase KB (`aidlc/spaces/default/codekb/trika-maiverix/`) is current and covers everything outside the four files above — route files (`app/privacy/page.tsx`, etc.), `lib/site.ts`, build/lint/test tooling, and the rest of the app. This scan does not re-derive any of that; it is referenced here, not duplicated.
