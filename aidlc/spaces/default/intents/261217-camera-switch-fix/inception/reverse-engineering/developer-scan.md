# Developer Code Scan Results

## Scan Coverage

**Intent**: camera-switch-fix — "in mobile when take a photo is selected only the back camera is allowed. Front camera switch is not given an option."

**Commit scanned**: c1e709ad9fc4c422dd7f967f53f795bb4f215206

**Focused paths deeply analyzed**:
- `app/upload/page.tsx` — the camera entry point, all state and flow
- `lib/cameraCapture.ts` — the `getUserMedia` call with the facing mode constraint
- `app/_components/FaceScanIllustration.tsx` — homepage hero illustration (read for completeness; no camera logic)
- `app/upload/guide/page.tsx` — static tips page; no camera logic
- `__tests__/cameraCapture.test.ts` — existing test; confirms the facing mode constraint

---

## Root Cause

**File**: `lib/cameraCapture.ts`, function `openCamera`, lines 20–23.

**Exact code**:
```ts
const stream = await navigator.mediaDevices.getUserMedia({
  video: { facingMode: 'environment' },
  audio: false,
});
```

The `facingMode: 'environment'` constraint locks the stream to the rear-facing (back) camera. The browser honours this by selecting the back camera and suppressing the camera-switch button in the native OS camera picker. There is no UI toggle or second button anywhere in the upload page or in `lib/cameraCapture.ts` that lets the user switch to the front camera.

The upload page (`app/upload/page.tsx`) calls `handleOpenCamera` → `openCamera(videoEl)` with no arguments. `openCamera` is a fixed function that always requests `facingMode: 'environment'`. The video element is a plain `<video autoPlay playsInline muted>` with no additional constraints and no switching logic.

**There is no camera-switching UI at all.** The page has a "Take Photo" button that captures the current frame, and a "Cancel" button, but no button to toggle between front and back cameras.

---

## Findings

### app/upload/page.tsx

- Line 7 imports `openCamera` from `lib/cameraCapture`.
- Lines 157–177 `handleOpenCamera`: renders the `<video>` by switching `status` to `'camera'`, then calls `openCamera(videoRef.current!)`. No constraints are passed. The error handler checks only `NotAllowedError` (permission denied) or a generic open-camera failure.
- Lines 331–358 camera viewfinder JSX: two buttons — "Take Photo" (`btn-capture`) and "Cancel" (`btn-cancel-camera`). No third button for camera switching. No `facing-mode` state.
- The `<input type="file">` at line 432–439 uses `accept="image/jpeg,image/png"` but has **no `capture` attribute** — so the file chooser path is not the problem. The file chooser opens the OS gallery/file picker without restricting camera access; that path is unrelated to the bug.
- The camera path (`handleOpenCamera`) is the only affected path. The file-upload path works normally and allows the user to pick any photo.

### lib/cameraCapture.ts

- Line 20–23: `getUserMedia({ video: { facingMode: 'environment' }, audio: false })`. This is the single root cause.
- `facingMode: 'environment'` is an exact constraint. On mobile browsers (iOS Safari, Chrome for Android), this locks to the back camera and removes the camera-flip button from the native viewfinder.
- The existing test (`__tests__/cameraCapture.test.ts`, test 4, lines 40–82) explicitly asserts `facingMode === 'environment'` — confirming the current behaviour is intentional but wrong for this use case.

### app/_components/FaceScanIllustration.tsx

- Pure static illustration for the homepage hero. Uses `next/image` with a local `hero-face-sample.webp`. Contains decorative SVG mesh and scan-line animation. No camera logic, no `getUserMedia`, no relation to the camera capture bug.

### app/upload/guide/page.tsx

- Static server component. Five photo tips as a list. No camera logic. Links to `/upload` via Next.js `Link`. The tips say "Centre your face and look straight at the camera" — neutral about which camera. Not relevant to the fix.

---

## Fix Options

Three approaches, from least to most invasive:

1. **Remove `facingMode` entirely** (simplest): Change `{ facingMode: 'environment' }` to `true`. The OS picker will give the user the choice of camera. The in-app viewfinder still shows the selected camera's feed. No new UI needed. Downside: on some browsers the default may be front-facing, which is not ideal for a skin analysis app — back camera gives better lighting and resolution for most users.

2. **Change to `facingMode: 'user'`** (front camera default): The app is for selfie-based skin analysis, so front camera is actually the natural default. This is the simplest directional fix. Downside: forces front camera; some users may want the back camera's higher-quality sensor.

3. **Add a camera-flip toggle** (best UX): Keep the initial `facingMode: 'environment'` (or `'user'`), add a "Flip camera" button in the viewfinder, and re-call `getUserMedia` with the opposite `facingMode` when tapped. This requires new state (`facingMode: 'environment' | 'user'`) in the upload page, a new button in the viewfinder JSX, and a modified `openCamera` function (or a new `switchCamera` helper) that accepts a `facingMode` argument. The existing test must be updated to pass the facing mode as a parameter.

The app is a skin analysis app — a selfie app — so **option 2 or 3** is recommended. Option 1 (removing the constraint) is the smallest diff and the most platform-portable.

---

## Files That Need Changing

| File | Change |
|---|---|
| `lib/cameraCapture.ts` | Modify `openCamera` to accept an optional `facingMode` parameter (or switch to `'user'`, or remove the constraint) |
| `app/upload/page.tsx` | If adding a flip toggle: add `facingMode` state; add a flip button in the camera viewfinder JSX; pass `facingMode` to `openCamera` |
| `__tests__/cameraCapture.test.ts` | Update test 4 to match whatever the new `openCamera` signature or default facing mode is |

No change is required in `app/_components/FaceScanIllustration.tsx`, `app/upload/guide/page.tsx`, or any other file.

---

## Handoff Summary

**Root cause**: `lib/cameraCapture.ts` line 21 — `facingMode: 'environment'` in the `getUserMedia` call locks the camera to the back camera. Mobile browsers (iOS Safari, Android Chrome) honour this constraint by disabling the user-facing camera-flip button in the native viewfinder. There is no camera-switching UI anywhere in the upload page.

**Files to change**:
1. `lib/cameraCapture.ts` — the `openCamera` function: remove the `facingMode` constraint, change it to `'user'`, or accept it as a parameter.
2. `app/upload/page.tsx` — if a flip toggle is added: new `facingMode` state, a "Flip" button in the viewfinder, passing the mode to `openCamera`.
3. `__tests__/cameraCapture.test.ts` — update test 4 to match the new signature or default.

**What is not relevant**: The `<input type="file">` path has no `capture` attribute and is not restricted. `FaceScanIllustration` and the guide page have no camera logic.

**Confidence**: High. The constraint is a single line in one file, confirmed by both code reading and the existing test.
