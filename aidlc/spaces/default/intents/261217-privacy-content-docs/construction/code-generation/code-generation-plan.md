# Code Generation Plan

Retroactive documentation only: `lib/pages.ts` (PAGES.privacy) and `app/_components/ContentPage.tsx` were already shipped and merged (commit history on `main`/`feat/light-mode-header-zindex-fix`). No new code is written; this stage confirms the existing `__tests__/pages.test.ts` (FR3.5: every `CONSENT_NOTICE` line verbatim in privacy page) still passes against the current `lib/pages.ts`/`ContentPage.tsx`, and that FAQ/About/Terms/Disclaimer remain visually unaffected.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "custom",
  "source": "team",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": ["Keep the existing test suite green; no new tests needed for retroactive docs of already-shipped, already-tested work."],
    "scope_floor": ["Keep the existing test suite green."]
  }
}
```
