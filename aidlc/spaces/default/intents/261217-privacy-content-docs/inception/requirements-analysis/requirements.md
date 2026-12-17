# Requirements — Privacy content & ContentPage styling (retroactive)

## Sources

- [desc] Initial description: document the already-shipped full Privacy Policy content rewrite and the `ContentPage.tsx` list/highlight/boldLead rendering upgrade for AI-DLC audit-trail completeness.
- [memory:reverse-engineering] `aidlc/spaces/default/intents/261217-privacy-content-docs/inception/reverse-engineering/developer-scan.md`.

## Requirements

- **FR1** — `PAGES.privacy` in `lib/pages.ts` must contain the full policy: a "Quick summary" section (`highlight: true`) presenting the `CONSENT_NOTICE` lines verbatim, plus the 10 substantive sections (Information we collect, How we use your photo, Your consent, Service providers, Security, Children, Your rights, Grievance Officer, Changes to this policy, Contact). [desc]
  - Pass/fail: `/privacy` renders all 11 sections; FR3.5's existing regression (every `CONSENT_NOTICE` line appears verbatim) passes.
- **FR2** — `ContentPage.tsx` renders `list: 'bullets'` sections with a `boldLead` option that bolds the label before each bullet's colon, and a `highlight` option that wraps a section in a callout box, while remaining backward-compatible with existing plain-paragraph and `list`/`link` usages added by a concurrently merged `fix/aboutus` PR. [desc]
  - Pass/fail: FAQ, About, Terms, and Disclaimer pages render unchanged (no `highlight`/`boldLead` set); Privacy's three list sections render with bold leads.
- **NFR1** — No copy change: this intent only documents already-shipped work; it introduces no new content or behavior. [desc]

## Assumptions & Open Questions

None.
