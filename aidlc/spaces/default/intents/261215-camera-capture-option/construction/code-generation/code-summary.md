# Code Summary — camera-capture-option

## Files Created

| File | Description |
|------|-------------|
| `lib/cameraCapture.ts` | New utility module: `isCameraSupported`, `openCamera`, `captureFrame`, `stopStream` |
| `__tests__/cameraCapture.test.ts` | 6 unit tests for the camera utility (all passing) |

## Files Modified

| File | Change |
|------|--------|
| `app/upload/page.tsx` | Added camera capture UI and logic; existing upload path unchanged |

## Key Implementation Decisions

- **`getUserMedia` on all devices** — single implementation, no mobile/desktop branching; `isCameraSupported()` guards the button, so desktop without a camera just hides it
- **`captureFrame` uses `OffscreenCanvas`** — consistent with existing `resizeImage.ts` pattern; falls back to 640×480 when `videoEl` reports 0 dimensions
- **`handleFile(f: File)` extracted** — shared between file input and camera capture paths; ensures size check, preview URL, and state transition run identically for both sources
- **Stream stored in `streamRef`** — prevents double-stop; cleanup `useEffect` on unmount guarantees the camera indicator is cleared even on hard navigation
- **`isCameraAvailable` state set in `useEffect`** — avoids SSR mismatch (the check calls `navigator`, which is undefined server-side)

## Test Coverage

| Test | Result | Covers |
|------|--------|--------|
| `isCameraSupported()` returns false in Node | ✓ | FR2.2 |
| `stopStream(null)` does not throw | ✓ | FR1.7 |
| `stopStream` stops all tracks | ✓ | FR1.6, NFR3 |
| `openCamera` passes `facingMode: environment` | ✓ | FR1.2 |
| `captureFrame` returns a Blob | ✓ | FR1.5 |
| `openCamera` rejects on `NotAllowedError` | ✓ | FR2.1 |
| Existing 12 assertions | ✓ | NFR2 |

**Total: 18/18 passing**

## Tests Not Executed

- `app/upload/page.tsx` UI behaviour (React component tests) — not executed here because React Testing Library + jsdom are not installed. UI correctness was verified during implementation by code review.

## Deviations from Plan

- None. All 5 plan steps completed as specified.
