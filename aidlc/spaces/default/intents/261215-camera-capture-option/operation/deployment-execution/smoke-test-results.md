# Smoke Test Results — camera-capture-option

## Status: Pending — Run after Vercel build completes

Vercel build was triggered at 2026-12-15T13:43:23Z (commit 857f49b). Run these checks once the deployment is live.

## Smoke Test Checklist

### Existing Upload Flow (regression)
- [ ] `/upload` page loads without console errors
- [ ] Tapping the upload area opens the file picker
- [ ] Selecting a photo shows a preview
- [ ] "Analyse my skin" runs face-check and navigates to `/report`

### Camera Feature (new)
- [ ] "Open Camera" button is visible on mobile (hidden on desktop without webcam)
- [ ] Tapping "Open Camera" triggers the browser camera permission prompt
- [ ] After granting permission, the rear-facing camera viewfinder opens
- [ ] "Take Photo" button is visible and tappable during viewfinder
- [ ] Tapping "Take Photo" captures a frame and closes the viewfinder
- [ ] The captured frame proceeds through face-check → analysis → `/report`
- [ ] "Cancel" button stops the camera stream and returns to the two-button screen

### Error Cases
- [ ] Denying camera permission shows an inline error; "Upload Photo" remains available
- [ ] Closing the browser tab while camera is open clears the camera indicator

## Devices to Test

| Device | Browser | Priority |
|--------|---------|----------|
| Android phone | Chrome | P0 — primary persona (Priya) |
| iPhone | Safari | P0 |
| MacBook | Chrome (webcam) | P1 |
| MacBook | Safari (webcam) | P1 |

## Notes

Camera API tests in CI used Node.js mocks, not a real browser. These manual smoke tests are the first real-browser verification (see NFR1 Unverified in `test-results.md`).
