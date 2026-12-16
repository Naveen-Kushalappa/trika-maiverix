# Dependencies — trika-maiverix (Daily Face)

## External Production Dependencies

| Package | Version | License | Used in |
|---|---|---|---|
| next | 16.5.1 | MIT | Entire application framework |
| react | 19.3.1 | MIT | All client and server components |
| react-dom | 19.3.1 | MIT | DOM rendering |
| @mediapipe/tasks-vision | ^1.4.0 | Apache-2.0 | lib/faceCheck.ts (dynamic import, browser-only) |

## External Dev Dependencies

| Package | Version | Purpose |
|---|---|---|
| tailwindcss | 4.3.3 | CSS utility framework |
| @tailwindcss/turbopack | 4.3.3 | Turbopack CSS loader for Tailwind |
| typescript | ^5 | Type checking |
| eslint | ^10 | Linting |
| eslint-config-next | 16.5.1 | ESLint preset for Next.js |
| @types/node | ^20 | Node.js types |
| @types/react | ^19 | React types |
| @types/react-dom | ^19 | React DOM types |

## Internal Cross-Module Dependencies

```
app/upload/page.tsx
  → lib/faceCheck.ts        (dynamic import on submit)
  → lib/resizeImage.ts      (direct import)
  → lib/qualityMessages.ts  (direct import; values and PhotoQualityReason type)
  → lib/cameraCapture.ts    (direct import; added at dde73a9)
  → next/navigation         (useRouter)

app/report/page.tsx
  → next/link

app/upload/guide/page.tsx
  → next/link

app/api/analyze/route.ts
  → next/server (NextRequest type only)

lib/cameraCapture.ts
  → (browser globals: navigator.mediaDevices, HTMLVideoElement, OffscreenCanvas)

lib/faceCheck.ts
  → @mediapipe/tasks-vision (dynamic import)
  → (browser globals: URL, Image, HTMLImageElement)

lib/resizeImage.ts
  → (browser globals: createImageBitmap, OffscreenCanvas)

lib/qualityMessages.ts
  → (no imports — constants only)

__tests__/cameraCapture.test.ts    → node:test, node:assert/strict, ../lib/cameraCapture.ts
__tests__/qualityMessages.test.ts  → node:test, node:assert/strict, ../lib/qualityMessages.ts
__tests__/resizeImage.test.ts      → node:test, node:assert/strict, ../lib/resizeImage.ts
```

No `lib/` module imports another `lib/` module, and none imports React or Next.js. There are no circular references.

### Planned internal dependencies (SPEC.md §10, PLAN.md B2–B4; not present)

```
lib/ingredientMap.ts   → (none expected; §8 concern vocabulary + ingredient IDs as constants)
recommendation rules   → lib/ingredientMap.ts, catalogue JSON
app/api/recommend      → recommendation rules, LLM provider SDK
```

PLAN.md lists task A1 (zod contract) as a prerequisite of B2. A1 is not done, so no shared concern-type module exists for B2 to import.

## Runtime-Only External Resources (not npm packages)

- MediaPipe WASM runtime: `cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm`
- BlazeFace TFLite model: `storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite`
- Google Fonts (Geist, Geist Mono): loaded via `next/font/google` at build time

## Planned Dependencies (not yet added)

Per SPEC.md and PLAN.md:
- `zod` — for schema validation of API contract (task A1)
- Vision AI provider SDK (open decision #2 in SPEC §16) — for real `/api/analyze`
- LLM provider SDK — for `summary` generation (task A4) and product explanations (task B4)

## Security Notes

- No API keys are present in the codebase; `.env.local` is gitignored.
- `@mediapipe/tasks-vision` is loaded from an external CDN at runtime — network unavailability blocks face detection. No integrity check (SRI hash) on the CDN resource, and the WASM URL uses `@latest`, so the runtime binary can drift from the `^1.4.0` npm version.
- No known security advisories flagged by inspection; dependency count is minimal.
