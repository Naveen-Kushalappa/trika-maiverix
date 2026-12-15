# Requirements Analysis Questions
# Intent: camera-capture-option
# Stage: requirements-analysis

---

## Q1. [Product] Camera implementation approach

The existing upload input in `app/upload/page.tsx` is a plain `<input type="file">` with no camera attribute. The face-check and resize pipeline are already source-agnostic — only the UI trigger needs changing. SPEC.md §6 US-2 specifies "camera **or** upload a file" as two separate affordances. Which implementation fits the sprint?

A. Add a `capture="environment"` attribute to a second hidden file input triggered by a "Take Photo" button — simplest; delegates camera to the OS, no viewfinder in-app. Works on mobile; on desktop most browsers just open the file picker.
B. Two separate buttons: "Upload Photo" (existing input) and "Open Camera" (new input with `capture="environment"`) — same OS delegation but visually explicit choice; still no in-app viewfinder.
C. Live `getUserMedia` viewfinder with an in-app shutter button — camera stream rendered in a `<video>` element, capture via canvas; requires camera permission prompt, MediaStream state management, and a stop-stream cleanup. Full control over UX.
X. Other (please specify)

[Answer]: B

---

## Q2. [Product] Desktop / browser compatibility requirement

Daily Face targets mobile-first (Priya persona), but the camera option must degrade gracefully on desktop where `capture` attribute has no effect and `getUserMedia` requires HTTPS + a webcam.

A. Mobile-only is fine — on desktop, hide the camera button or show a "camera only available on mobile" message.
B. Desktop should also work — if the user is on a laptop with a webcam, the camera option should function (favours option C from Q1).
C. Desktop can silently fall back to the file picker — same button, different behaviour per device.
X. Other (please specify)

[Answer]: B

---

## Q3. [Product] Placement and visual treatment

Where should the camera option appear on the upload page (`/upload`)?

A. Replace the current single upload button with two side-by-side options: "Upload Photo" and "Take Photo" — equal prominence.
B. Keep the current upload flow as primary; add a secondary "Use Camera" link or button below it.
C. Show a choice screen before the existing upload area (a step added before the file input).
X. Other (please specify)

[Answer]: A
