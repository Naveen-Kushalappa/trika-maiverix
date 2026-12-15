# Requirements — camera-capture-option

## Intent Analysis

Add a camera capture path to Daily Face alongside the existing file-upload path. Users will see two equal-prominence options on `/upload`: "Upload Photo" (unchanged) and "Open Camera" (new, powered by `getUserMedia`). Captured frames are handed to the existing face-check → resize → `/api/analyze` pipeline without modification. The goal is to let mobile and desktop users take a live photo without leaving the app.

---

## Functional Requirements

### FR1 — Camera button on upload page

The system shall provide a camera capture option on `/upload` with equal visual prominence to the existing upload option.

**FR1.1** The upload page shall render two side-by-side buttons: "Upload Photo" (triggers existing `<input type="file">`) and "Open Camera" (triggers the getUserMedia flow).

**FR1.2** "Open Camera" shall call `getUserMedia({ video: { facingMode: 'environment' } })` to request the rear-facing camera on mobile and the default camera on desktop.

**FR1.3** The browser's native camera permission prompt shall be shown to the user; the app shall not attempt to bypass or suppress it.

**FR1.4** On permission granted, a live video stream shall be rendered in a `<video>` element (the viewfinder) within the upload page UI.

**FR1.5** The user shall be able to capture a still frame by tapping/clicking a shutter button; the frame shall be drawn to an `OffscreenCanvas` (or `HTMLCanvasElement`) and exported as a JPEG `Blob`.

**FR1.6** On capture, all active media tracks shall be stopped immediately (freeing the camera), and the captured `Blob` shall be passed to `handleFileChange` (or equivalent) so the existing face-check → resize → submit pipeline runs unchanged.

**FR1.7** The user shall be able to cancel the camera before capturing; cancellation shall stop all active media tracks and return the UI to the initial two-button state.

### FR2 — Camera error handling

The system shall handle camera errors gracefully with inline, user-readable messages.

**FR2.1** If the user denies camera permission (`NotAllowedError`), the system shall display an inline error message and keep the "Upload Photo" option available.

**FR2.2** If `getUserMedia` is unavailable (e.g. non-HTTPS context, unsupported browser), the system shall display an inline message directing the user to use "Upload Photo" instead; the camera button shall be hidden or disabled in this case.

**FR2.3** If the camera stream is interrupted after opening (e.g. device disconnected, permission revoked), the system shall stop the stream, display an inline error message, and return to the two-button state.

---

## Non-Functional Requirements

**NFR1 — Browser compatibility:** The camera flow shall work on iOS Safari 15+, Chrome for Android 90+, Chrome desktop 90+, Firefox desktop 90+, and Safari desktop 15+, all served over HTTPS. Localhost is exempt (getUserMedia works without HTTPS on localhost).

**NFR2 — Pipeline integrity:** The image produced by the camera path shall pass through `lib/faceCheck.ts`, `lib/resizeImage.ts`, and `POST /api/analyze` without any modification to those modules.

**NFR3 — Stream cleanup:** All MediaStream tracks shall be stopped before the camera UI unmounts or the user navigates away; no phantom camera indicators shall remain active in the browser tab.

---

## Constraints

- `getUserMedia` requires a secure origin (HTTPS) in production; `localhost` is exempt for development. The existing deployment environment must serve the app over HTTPS.
- The captured frame size fed to `resizeImage` must be ≤ 10 MB before resize (consistent with the existing file-size guard).
- The face-check library (`lib/faceCheck.ts`) and resize library (`lib/resizeImage.ts`) must not be modified.
- The `/api/analyze` contract (SPEC.md §8) must not be changed.

---

## Assumptions

- The app is (or will be) deployed over HTTPS in any non-localhost environment.
- Mobile browsers' `facingMode: 'environment'` hint reliably selects the rear camera on the target devices (iOS Safari, Chrome for Android).
- `OffscreenCanvas` (or `HTMLCanvasElement`) is available in the target browsers for frame capture.

---

## Out of Scope

- Video recording or real-time video analysis.
- Front/rear camera toggle (rear-facing default is sufficient for the hackathon persona).
- Flash / torch control.
- Photo library access (covered by the existing "Upload Photo" file input).
- Modifying the face-check, resize, or API-route logic.
- User accounts, photo storage, or progress tracking.

---

## Open Questions

None — all scope decisions resolved during requirements elicitation.
