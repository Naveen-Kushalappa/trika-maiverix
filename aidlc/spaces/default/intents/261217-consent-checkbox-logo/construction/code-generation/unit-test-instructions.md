New regression test file `__tests__/consentCheckboxColorHeaderLogo.test.ts`:

1. FR1: assert `app/consent/page.tsx` source contains `accent-brand` for each of the three checkbox inputs (regex match count >= 3, or per-testid proximity check).
2. FR2: assert `app/_components/SiteHeader.tsx` source's logo `<Image>` className contains `h-10` (not `h-8`) and still contains `w-auto`.

Re-run the full existing suite (`node --experimental-transform-types --test '__tests__/**/*.test.ts'`) — must stay green aside from the 2 known pre-existing unrelated failures.
