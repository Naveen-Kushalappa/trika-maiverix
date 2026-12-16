# Dependencies — trika-maiverix (Daily Face)

## External Production Dependencies

| Package | Version | License | Used in |
|---|---|---|---|
| next | 16.5.1 | MIT | Entire application framework |
| react | 19.3.1 | MIT | All components |
| react-dom | 19.3.1 | MIT | DOM rendering |
| @mediapipe/tasks-vision | ^1.4.0 | Apache-2.0 | lib/faceCheck.ts (dynamic import, browser-only) |

## External Dev Dependencies

| Package | Version | Purpose |
|---|---|---|
| tailwindcss, @tailwindcss/turbopack | 4.3.3 | CSS utilities and Turbopack loader |
| typescript | ^5 | Type checking |
| eslint, eslint-config-next | ^10, 16.5.1 | Linting |
| @types/node, @types/react, @types/react-dom | ^20, ^19, ^19 | Type definitions |

## Internal Cross-Module Dependencies

```
app/upload/page.tsx
  → lib/cameraCapture.ts    (camera path)
  → lib/faceCheck.ts        (dynamic import on submit)
  → lib/resizeImage.ts      (direct import)
  → lib/qualityMessages.ts  (direct import)
  → next/navigation         (useRouter)
  ⇄ sessionStorage['df_analysis'] (write) → app/report/page.tsx (read)

lib/ingredientMap.ts → lib/catalogue.ts (CONCERN_TYPES, ConcernType only)
lib/catalogue.ts, lib/consent.ts → none
scripts/validateCatalogue.ts → lib/catalogue.ts, node:fs, node:path; reads data/catalogue.json
__tests__/ingredientMap.test.ts → lib/ingredientMap.ts, node:test, node:fs; reads data/catalogue.json
B3 (planned) → lib/ingredientMap.ts, lib/catalogue.ts; no new npm dependency

app/report/page.tsx, app/upload/guide/page.tsx → next/link
app/page.tsx → next/image, next/link, public/next.svg, public/vercel.svg
app/consent/page.tsx → lib/consent, next/navigation
app/_components/ConsentGuard.tsx → lib/consent, next/navigation
app/upload/guide/page.tsx → ConsentGuard, next/link
app/report/page.tsx → next/link
app/api/analyze/route.ts → next/server (NextRequest type only)
lib/faceCheck.ts → @mediapipe/tasks-vision, browser globals
lib/resizeImage.ts → createImageBitmap, OffscreenCanvas
lib/qualityMessages.ts → none
```

Navigation links: `/` → `/consent`; consent → `/upload/guide`; guide → `/` ("Back"), `/upload`, `/consent`; report → `/consent`. No new dependency is required for a header/footer.

## Runtime-Only External Resources

- MediaPipe WASM: `cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm`
- BlazeFace TFLite: `storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite`
- Google Fonts (Geist, Geist Mono) via `next/font/google` at build time

## Planned Dependencies (not yet added)

- `zod` — API contract validation (task A1)
- Vision AI provider SDK (open decision #2, SPEC §16) and LLM SDK (tasks A4, B4)
- None required for consent; the project avoids new dependencies (SPEC §15). DOM test tooling would be a new dependency.

## Security Notes

- No API keys in the codebase; `.env.local` is gitignored.
- CDN resources are loaded unpinned (`@latest`) and without SRI; network loss blocks face detection.
- `/api/analyze` is unauthenticated and consent-unaware.

## Internal Dependencies: rules modules (product-recommendations scan)
- `lib/ingredientMap.ts` -> `lib/catalogue.ts` (CONCERN_TYPES, ConcernType). `lib/explanationGuard.ts` -> `lib/catalogue.ts` (types only). `scripts/validateCatalogue.ts` -> `lib/catalogue.ts`, reads `data/catalogue.json`.
- `app/report/page.tsx` -> `lib/site` (CARD_MAIN_CLASS, CARD_CLASS), `next/link`; no import of any rules module yet.
- Planned: `app/api/recommend/route.ts` -> `lib/ingredientMap`, `lib/catalogue`, `lib/explanationGuard`, `data/catalogue.json`, an LLM SDK (new dependency, undecided); `app/recommendations/page.tsx` -> `lib/catalogue` (PRICE_TIERS), `@/lib/site`.

## Internal Dependencies Added (responsive-spacing scan)
- `app/layout.tsx` -> `SiteHeader`, `SiteFooter`, `lib/site.ts`; `SiteFooter` -> `Copyright` -> `lib/site.ts`.
- `app/page.tsx` -> `StepIcon`, `lib/site.ts`. Content pages -> `ContentPage` -> `lib/pages.ts` -> `lib/consent.ts`, `lib/site.ts`.
