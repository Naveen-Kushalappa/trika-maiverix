# Rollback Runbook — camera-capture-option

## When to Roll Back

Roll back if, after deploying the camera feature:
- The existing upload flow breaks (users cannot upload photos)
- The face-check or analysis pipeline stops working
- The `/upload` page crashes or shows a blank screen
- A critical JavaScript error appears in the Vercel logs

Do **not** roll back for:
- Camera not working on a specific device (non-critical; upload still works)
- Camera permission prompt not appearing (non-critical; upload still works)

## Rollback Procedure

### Option 1: Vercel Dashboard (fastest, ~30 seconds)

1. Open the Vercel project dashboard.
2. Go to **Deployments**.
3. Find the last known-good deployment (the one before this PR was merged).
4. Click **…** → **Promote to Production**.
5. Vercel instantly swaps back to the previous build.

### Option 2: Git Revert

```bash
git revert HEAD --no-edit
git push origin main
```

Vercel picks up the new commit and redeploys automatically. Takes ~1-2 minutes for the build.

## Verification After Rollback

- [ ] Open `/upload` — confirm the upload button is visible and functional.
- [ ] Upload a photo — confirm face-check and analysis run end-to-end.
- [ ] The "Open Camera" button should be gone (reverted).

## Impact Assessment

This change is purely additive (new button, new utility module). Rolling back removes the camera option but leaves the existing upload flow 100% intact. No data, no schema, no server-side configuration is affected.
