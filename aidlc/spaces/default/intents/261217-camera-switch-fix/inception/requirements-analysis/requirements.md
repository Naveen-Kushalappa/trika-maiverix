# Requirements

## Sources

Initial description: in mobile when take a photo is selected only the back camera is allowed. Front camera switch is not given an option.

Brownfield codebase: `aidlc/spaces/default/codekb/trika-maiverix/`

## Functional Requirements

### FR1 — `openCamera` accepts a facingMode parameter

`lib/cameraCapture.ts` `openCamera` must accept an optional `facingMode: 'user' | 'environment'` parameter (default: `'environment'` to preserve the existing back-camera default). It passes this value to the `getUserMedia` `video.facingMode` constraint.

**Acceptance criteria:** Given a call to `openCamera(videoEl, 'user')`, `getUserMedia` is called with `video: { facingMode: 'user' }`. Given a call with no second argument, `getUserMedia` is called with `video: { facingMode: 'environment' }`. The existing test (test 4 in `__tests__/cameraCapture.test.ts`) must pass against the new signature.

### FR2 — Camera viewfinder includes a "Flip camera" button

`app/upload/page.tsx` camera viewfinder (the `status === 'camera'` branch) must include a "Flip camera" button alongside "Take Photo" and "Cancel". Pressing it stops the current stream, toggles `facingMode` between `'user'` and `'environment'`, and re-opens the camera with the new facing mode.

**Acceptance criteria:** Given the camera viewfinder is open on a mobile device, a "Flip camera" button is visible. Given the user taps "Flip camera", the viewfinder switches to the front camera if it was showing the back camera, and vice versa. The button is accessible (`data-testid="btn-flip-camera"`).

## Non-Functional Requirements

### NFR1 — Camera switch latency

The camera flip must complete within a visually acceptable time (target: stream reopens within 1 second on a modern mobile device). No hard performance test is added; this is a manual verification target for the Thursday hand-testing session.

## Assumptions & Open Questions

- Default remains `'environment'` (back camera) to minimise behaviour change.
- No icon for the flip button — text label "Flip camera" is sufficient.
- Pages and browser-only modules have no automated tests (team.md); the flip button interaction is verified by hand.
