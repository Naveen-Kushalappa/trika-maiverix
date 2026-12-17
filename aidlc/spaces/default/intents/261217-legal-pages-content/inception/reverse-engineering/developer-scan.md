# Developer Code Scan — Legal Pages Content (Terms, Disclaimer, Consent)

**Scope note**: This scan covers only the five areas requested below. The full
codebase KB is current under `aidlc/spaces/default/codekb/trika-maiverix/` —
refer to it for anything outside this scope rather than re-deriving it here.

## Sources

- `lib/pages.ts`
- `app/_components/ContentPage.tsx`
- `app/terms/page.tsx`
- `app/disclaimer/page.tsx`
- `app/consent/page.tsx`
- `lib/consent.ts`
- `__tests__/pages.test.ts`
- `__tests__/consent.test.ts`
- `__tests__/site.test.ts`, `__tests__/layout.test.ts` (consent-link assertions only)

## 1. `lib/pages.ts` — content model and current `terms`/`disclaimer` drafts

### Types (exact, verbatim)

```ts
export interface PageSection {
  heading: string;
  body: string[];
  /** Show `body` as a list instead of paragraphs. */
  list?: 'bullets' | 'numbers';
  /** Words in `body` to show as a link, and the page they open. */
  link?: { text: string; href: string };
  /** Bold each item's short leading label (e.g. "Hosting:"), bullets only. */
  boldLead?: boolean;
  /** Render as a highlighted callout box with checkmark bullets (implies list). */
  highlight?: boolean;
}

export interface PageContent {
  title: string;
  intro?: string;
  sections: PageSection[];
}

export type PageKey = 'faq' | 'about' | 'terms' | 'disclaimer' | 'privacy';
```

`PAGES: Record<PageKey, PageContent>` holds all five pages' content as plain
data (no React), specifically so `node:test` can assert on it directly.

Capability notes for reuse (derived from how `privacy` already uses them —
the richest existing example, see section 2 for the renderer behavior):

- A section with no `list` renders each `body` string as its own `<p>`.
- `list: 'bullets'` / `'numbers'` renders `body` as `<ul>`/`<ol>` list items.
- `boldLead: true` (bullets only) bolds a short leading label matched by
  regex `/^([A-Z][^.:]{0,38}[.:])\s+([\s\S]*)$/` against each list item's
  text — i.e. a leading capitalized phrase up to 38 chars ending in `.` or
  `:`, e.g. `'Hosting:'` or `'Your face photo.'`. No change to stored text,
  only to rendering.
- `link: { text, href }` turns the first literal occurrence of `text` inside
  the matching body string into a `<Link>`. The test suite enforces (see
  section 5) that every section with a `link` must have `text` appear
  verbatim inside one of that section's `body` entries.
- `highlight: true` renders the section as a bordered/shadowed callout card
  with checkmark (✓) bullets instead of plain bullets/paragraphs — used
  today only by `privacy`'s "Quick summary" section, whose `body` is spread
  directly from `CONSENT_NOTICE` (`body: [...CONSENT_NOTICE]`).
- `intro` (optional, on `PageContent`) renders once under the `<h1>`, above
  all sections, in muted larger text.

### Current `terms` entry (verbatim, lines 113–149)

```ts
terms: {
  title: 'Terms & Conditions',
  intro:
    'Draft terms for DailyFace. This text is a draft pending legal review and is not yet final.',
  sections: [
    { heading: 'Use of the service', body: [...] },
    { heading: 'Cosmetic guidance only', body: [...] },
    { heading: 'Accuracy', body: [...] },
    { heading: 'Acceptable use', body: [...] },
    { heading: 'Changes to these terms', body: [...] },
  ],
},
```

5 short sections, one paragraph each, no `list`/`link`/`boldLead`/`highlight`
used anywhere in `terms` today. The `intro` contains the exact substring
`"draft pending legal review"` (case-insensitive), which a test depends on
(section 5).

### Current `disclaimer` entry (verbatim, lines 150–166)

```ts
disclaimer: {
  title: 'Disclaimer',
  intro: DISCLAIMER,
  sections: [
    {
      heading: 'Not medical advice',
      body: [DISCLAIMER, 'If you are worried about your skin, please see a doctor or dermatologist.'],
    },
    {
      heading: 'Accuracy',
      body: ['Results are AI-generated and may not be 100% accurate.'],
    },
  ],
},
```

`DISCLAIMER` is imported from `lib/site.ts` (not read in this scan — see
codebase KB) and is reused verbatim as both the page `intro` and the first
line of the "Not medical advice" section body. A test (section 5) asserts
the disclaimer page's full text contains `DISCLAIMER` verbatim, plus the
substrings `"AI-generated"` and `"100% accurate"`.

### `privacy` entry as the richest working example

`privacy` (lines 167–258) is the most fully-developed page and demonstrates
every `PageSection` capability in combination: a `highlight` "Quick summary"
section built directly from `CONSENT_NOTICE`, several `list: 'bullets'` +
`boldLead: true` sections ("Information we collect", "How we use your
photo", "Service providers"), plain-paragraph sections ("Your consent",
"Security", "Children", "Your rights", "Grievance officer", "Changes to this
policy", "Contact"), and an `about`-style numbered list is not used here but
is in `about`. This is the pattern to mirror when expanding `terms` and
`disclaimer` to full legal content — reuse the same section shapes rather
than inventing new `PageSection` capabilities unless the upcoming
requirements genuinely need something `ContentPage` doesn't support yet.

## 2. `app/_components/ContentPage.tsx` — shared renderer

Exports a single default `ContentPage({ page, testId, children })` component,
used identically by all content pages (`faq`, `about`, `terms`, `disclaimer`,
`privacy`).

Render structure:
- `<main data-testid={testId}>` → `<h1>{page.title}</h1>`, optional
  `<p>{page.intro}</p>`, then one `<Section>` per `page.sections[]` entry, then
  `children` (used only by the privacy route today, not scanned here).
- `Section`: renders `<h2>{section.heading}</h2>` then `SectionBody`. If
  `section.highlight`, wraps both in a bordered/shadowed card
  (`rounded-2xl border border-surface-border bg-surface ...`); otherwise a
  plain `<section>`.
- `SectionBody`: branches on `highlight` → `list` → plain paragraphs, in that
  priority order:
  1. `highlight`: `<ul>` of `<li>` with a `✓` icon span (`text-brand`) per
     `body` entry, each entry run through `BodyText`.
  2. `list` set (and not highlight): `<ol>`/`<ul>` (`list-decimal`/`list-disc`)
     of `<li>`, each entry through `BodyText` with `boldLead` passed through.
  3. neither: one `<p>` per `body` entry, through `BodyText` (no `boldLead`
     support in the paragraph branch — `boldLead` only applies to list items).
- `BodyText({ text, link, boldLead })`: if `link` is given and `link.text` is
  found as a literal substring of `text`, splits `text` around the first
  match and renders `link.text` as a `<Link href={link.href}>` (styled
  underline, focus-visible outline); otherwise, if `boldLead`, runs
  `boldLeadLabel(text)` (bold the leading label as described in section 1);
  otherwise returns `text` unchanged.
- Keys: `Section` is keyed by `section.heading` (map in `ContentPage`);
  list/paragraph items are keyed by their own `text` value (`body.map((text) => ... key={text}`),
  so **two identical strings in the same `body` array would collide** —
  content authors must keep every body entry within one section unique.

No other capability exists in this renderer today (no nested lists, no
multiple links per section, no headings within a section, no tables). Any
new structural need beyond `list`/`link`/`boldLead`/`highlight`/`intro`
would require extending `PageSection`/`ContentPage`, which is out of scope
for a content-only change unless requirements explicitly call for it.

## 3. `app/terms/page.tsx` and `app/disclaimer/page.tsx` — route wrappers

Both are trivial, nearly identical server components:

```tsx
// app/terms/page.tsx
export const metadata: Metadata = { title: 'Terms & Conditions | DailyFace' };
export default function TermsPage() {
  return <ContentPage page={PAGES.terms} testId="page-terms" />;
}
```

```tsx
// app/disclaimer/page.tsx
export const metadata: Metadata = { title: 'Disclaimer | DailyFace' };
export default function DisclaimerPage() {
  return <ContentPage page={PAGES.disclaimer} testId="page-disclaimer" />;
}
```

Neither passes `children`, is a client component, or does anything beyond
wiring `PAGES.<key>` + a `testId` into `ContentPage`. A content-only change
should be satisfiable entirely inside `lib/pages.ts` (and `lib/consent.ts` if
consent notice text changes) — these two files should not need to change
unless the `data-testid` or metadata title conventions change, which a test
checks (section 5, "each route file has a '| DailyFace' title and renders
ContentPage").

## 4. `app/consent/page.tsx` and `lib/consent.ts` — consent page

`app/consent/page.tsx` is a client component (`'use client'`). On mount it
clears any existing consent (`clearConsent(sessionStorage)` in a `useEffect`
with no deps — "arriving here starts a fresh consent"). It renders:
- An `<h1>Before you start</h1>`.
- A `<ul data-testid="consent-notice">` of `<li>` built directly by mapping
  `CONSENT_NOTICE` (imported from `lib/consent.ts`) — each line gets a ✓
  badge and is shown as plain text, **not** through `ContentPage`/
  `PageSection` at all. This page does not use `lib/pages.ts` or
  `ContentPage.tsx`.
- A single checkbox (`data-testid="consent-checkbox"`, label "I agree")
  bound to local `agreed` state.
- A "Continue" button (`data-testid="consent-continue"`) disabled while
  `!agreed`; `onClick` calls `giveConsent(sessionStorage)` (catching storage
  errors into a visible `role="alert"` error message) then
  `router.push('/upload/guide')`.

**Important:** the task description mentions "three-checkbox" consent gating
(age/photo-is-own-face/agreement, matching the pasted Consent page draft
content seen in this session's background) — but the current implementation
has **only one checkbox** ("I agree") gating a single `CONSENT_NOTICE` list,
not three separate checkboxes. This is a gap between the current code and
any new consent copy/requirements; the requirements stage will need to
decide whether `app/consent/page.tsx` itself changes (e.g., three checkboxes)
or whether only `CONSENT_NOTICE`'s copy changes while the one-checkbox
mechanism stays. This scan documents current state only; it does not decide
that question.

`lib/consent.ts` exports:
- `CONSENT_KEY = 'df_consent'`, `NOTICE_VERSION = 'v2'`.
- `ConsentStorage` interface (storage-like: `getItem`/`setItem`/`removeItem`),
  used so consent logic is testable with `node:test` without a browser.
- `ConsentEntry { version: string; at: string }`.
- `CONSENT_NOTICE: readonly string[]` — the exact 7 lines shown on the
  consent page and spread into `PAGES.privacy`'s "Quick summary" highlight
  section (`body: [...CONSENT_NOTICE]`). **This array is shared between the
  consent page and the privacy page** — changing any line changes both
  places at once. Current lines (verbatim):
  1. `'We use your face photo only to analyse your skin.'`
  2. `'Your photo is not stored. It is used for this one analysis and then discarded.'`
  3. `'Your photo is never shared publicly or with other users.'`
  4. `'Your photo is never used to train AI models.'`
  5. `'The result is cosmetic guidance, not medical advice.'`
  6. `'AI-generated results may not always be 100% accurate.'`
  7. `'You will be asked to agree again for each new photo.'`
- `giveConsent(storage, now?)` — writes `{ version: NOTICE_VERSION, at: ISOString }` JSON to `CONSENT_KEY`.
- `hasConsent(storage)` — true only if stored JSON parses, has `version === NOTICE_VERSION` and a non-empty string `at`; false on any storage/parse error.
- `clearConsent(storage)` — removes the key, swallowing storage errors.

## 5. Test coverage that must keep passing

### `__tests__/pages.test.ts` (covers `terms`, `disclaimer`, and all of `PAGES`)

- `'every page has a title and at least one section (FR3)'` — every
  `PAGES[key]` needs `title.length > 0` and `sections.length > 0`.
- `'FAQ covers the five questions (FR3.1)'` — untouched by this change but
  shares the file; do not regress.
- `'About Us shows the supplied copy'` — exact `deepEqual` on
  `PAGES.about.sections` — **do not touch `about`** in this change; any
  edit to `lib/pages.ts` must leave this object reference-equal in value.
- `'every section link has its words in the text, and ContentPage renders
  it'` — for **every** page (including `terms`/`disclaimer` once they gain
  `link`s), if a section has `link`, at least one `body` entry must
  `.includes(link.text)`. Also asserts `ContentPage.tsx` source still
  contains a `<Link ... href={link.href}` element (renderer not expected to
  change).
- `'About Us shows only the supplied contact address, and no old draft
  text'` — scoped to `about`, not affected here.
- **`'Terms says it is a draft pending legal review (FR3.3)'`** — asserts
  `allText('terms')` matches `/draft pending legal review/i` (case
  insensitive) somewhere across title+intro+headings+body. **This exact
  phrase (or one matching that regex) must remain somewhere in the terms
  page content** after this change, unless a future requirement explicitly
  retires the "draft" framing (out of scope to presume here).
- **`'Disclaimer has the exact sentence and the accuracy line (FR3.4)'`** —
  asserts `allText('disclaimer')` (a) contains `DISCLAIMER` (from
  `lib/site.ts`) as a verbatim substring, (b) matches `/AI-generated/`, (c)
  matches `/100% accurate/`. All three must remain true after content
  changes to `disclaimer`.
- `'Privacy contains every consent notice line (FR3.5)'` — every line of
  `CONSENT_NOTICE` must appear verbatim somewhere in `allText('privacy')`.
  **This is the test referenced by the task's "FR3.5" pointer** — it
  constrains `privacy`/`CONSENT_NOTICE`, not `terms`/`disclaimer`/`consent`
  directly, but it means: if `CONSENT_NOTICE` text changes as part of this
  work, `PAGES.privacy`'s "Quick summary" section (which spreads
  `CONSENT_NOTICE` verbatim) automatically stays in sync because it's the
  same array reference — no separate edit needed there, and no equivalent
  test exists requiring the **consent page itself** to repeat every
  `CONSENT_NOTICE` line verbatim beyond what it already renders directly
  from the array.
- `'each route file has a "| DailyFace" title and renders ContentPage
  (FR3)'` — for `terms`/`disclaimer`/etc.: route file must have
  `export const metadata`, a title matching `/title: '[^']+ \| DailyFace'/`,
  and `<ContentPage` in source. Both `app/terms/page.tsx` and
  `app/disclaimer/page.tsx` already satisfy this and should not need
  changes for a content-only update.
- `'Privacy route is a server page that links to /consent and never clears
  consent (FR3.5)'` — scoped to the privacy route file, not terms/disclaimer;
  unaffected by this change unless privacy content also changes.

### `__tests__/consent.test.ts` (covers `lib/consent.ts`)

- Functional tests for `giveConsent`/`hasConsent`/`clearConsent` (FR2.1–FR2.3,
  NFR1) — pure storage-shape tests, unaffected by notice **copy** changes.
- **Content-shape tests on `CONSENT_NOTICE` that any copy change must keep
  passing:**
  - `'notice says analysis only, not stored, not medical advice (FR1.2)'` —
    `CONSENT_NOTICE.join(' ').toLowerCase()` must match `/only to analyse/`,
    `/not stored/`, `/not medical advice/`.
  - `'notice says no sharing, no AI training, and results may be inaccurate
    (FR1.2)'` — must match `/never shared publicly or with other users/`,
    `/never used to train ai models/`, `/may not always be 100% accurate/`.
  - `'notice has no storage opt-in and no withdraw wording (FR1.5, FR1.6)'`
    — must **not** match `/opt[- ]?in|save my photo|withdraw|revoke/`
    (case-insensitive join). **This is a hard constraint**: new consent copy
    (e.g. the three-checkbox draft content referenced in this session's
    background, which uses phrasing like "I agree to DailyFace processing
    my photo") must avoid introducing the words "opt-in"/"opt in", "save my
    photo", "withdraw", or "revoke" anywhere in `CONSENT_NOTICE`, or this
    test breaks.

### `__tests__/site.test.ts` and `__tests__/layout.test.ns` — `/consent` link checks

- Both files assert that certain nav/landing elements link to `/consent`
  (e.g. `['Get started', '/consent']`, `['Get Started', '/consent']`, and a
  route-list check in layout.test.ts covering `app/consent/page.tsx` among
  other routes). These are structural (route existence / nav wiring), not
  about `CONSENT_NOTICE` copy — unaffected by a content-only change unless
  the `/consent` route path or its existence changes.

## Summary of what Requirements/Code-Generation must respect

1. Expand `PAGES.terms` and `PAGES.disclaimer` in `lib/pages.ts` using only
   the existing `PageSection` capabilities (`list`, `link`, `boldLead`,
   `highlight`, `intro`) — `ContentPage.tsx` needs no changes for a
   content-only fill-in, following the `privacy` entry as the model.
2. Keep the `"draft pending legal review"` phrase (or equivalent matching
   the FR3.3 regex) somewhere in `terms` unless a requirement explicitly
   removes the draft framing.
3. Keep `DISCLAIMER` (from `lib/site.ts`), `"AI-generated"`, and
   `"100% accurate"` present in `disclaimer`'s combined text.
4. Any change to `CONSENT_NOTICE` in `lib/consent.ts` must still satisfy the
   three content-shape assertions in `consent.test.ts` (the three phrase
   groups above), especially the "no opt-in/save my photo/withdraw/revoke"
   negative-match constraint — directly relevant to the three-checkbox
   consent draft content mentioned in this session's background, which
   needs careful wording if folded into `CONSENT_NOTICE`.
5. `app/consent/page.tsx` currently implements a **single checkbox**
   ("I agree") gating a flat `CONSENT_NOTICE` list — not the three separate
   checkboxes (age / own-photo / processing-agreement) the pasted consent
   draft describes. Whether to change the consent page's checkbox structure
   is a requirements decision, not assumed here.
6. `app/terms/page.tsx`, `app/disclaimer/page.tsx`, and
   `ContentPage.tsx` need no changes for a pure content fill-in; the FR3
   route-shape test already passes for both and should keep doing so.
7. Do not modify `PAGES.about` or `PAGES.faq` — both have their own
   `deepEqual`/shape tests unrelated to this change.
