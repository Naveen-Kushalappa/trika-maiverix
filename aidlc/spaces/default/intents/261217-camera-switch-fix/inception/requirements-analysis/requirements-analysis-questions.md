# Requirements Analysis Questions

## Sources

Initial description: in mobile when take a photo is selected only the back camera is allowed. Front camera switch is not given an option.

## Q1. [Developer] What should the default camera be when the viewfinder opens?

The existing `openCamera` function uses `facingMode: 'environment'` (back/rear camera). For a facial skin analysis app, the front camera is more natural for selfie use. However, changing the default is a behavioural change.

A. Keep the current default (`environment` — back camera); add a flip button so the user can switch to front
B. Change the default to `user` (front/selfie camera); add a flip button to switch to back
C. No default preference — let the OS decide (remove the `facingMode` constraint entirely)
X. Other (please specify)

[Answer]: A

## Assumption Confirmation

A. Accept assumptions
B. Convert to follow-up questions

[Answer]: A

## Assumptions & Open Questions

- It is assumed that Q1 answer A is correct: the existing back-camera default is preserved and a flip button is added, minimising behaviour change and test impact.
- The flip button label "Flip camera" is assumed sufficient without an icon (can be revisited in a later pass if the team wants a camera-flip icon).
