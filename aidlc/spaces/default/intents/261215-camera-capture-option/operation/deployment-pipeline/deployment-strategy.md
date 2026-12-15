# Deployment Strategy — camera-capture-option

## Target Environment

**Platform:** Vercel  
**Strategy:** Push to `main` → Vercel auto-deploy (atomic swap, zero-downtime)  
**HTTPS:** Vercel provides HTTPS on all deployments; `getUserMedia` (camera API) requires HTTPS and is satisfied by default.

## How This Change Deploys

This change modifies two files in the existing Next.js app:
- `lib/cameraCapture.ts` (new utility module)
- `app/upload/page.tsx` (UI update)
- `__tests__/cameraCapture.test.ts` (new test file)

Vercel rebuilds the entire Next.js app on each `main` push. The new camera utility is bundled at build time. No schema changes, no new environment variables, no new server-side dependencies.

## Deployment Steps

1. Merge PR to `main` (or push directly).
2. Vercel picks up the push and starts a build (`next build`).
3. On build success, Vercel atomically swaps the deployment — zero downtime.
4. Verify camera capture works in the Vercel preview URL before promoting to production (optional but recommended).

## Camera-Specific Verification

After deploy, open the app on a mobile device and confirm:

- [ ] "Open Camera" button appears on `/upload` alongside "Upload Photo"
- [ ] Tapping "Open Camera" triggers the browser's camera permission prompt
- [ ] After granting permission, the rear camera viewfinder opens
- [ ] Tapping "Take Photo" captures a frame and passes it through the face-check → analysis pipeline
- [ ] Tapping "Cancel" stops the camera stream and returns to the upload screen
- [ ] On a device that denies camera permission, an error message appears and "Upload Photo" remains available

## Environment Variables

No new environment variables required. The camera API is a browser-side feature; no server-side keys or configuration are needed.

## Promotion Gates

For this hackathon scope, a single Vercel deployment suffices. If you have preview deployments configured, verify on the preview URL before merging to production.
