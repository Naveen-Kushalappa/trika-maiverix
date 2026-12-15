# CD Configuration — camera-capture-option

## Platform: Vercel (auto-deploy on push to main)

No explicit CD pipeline configuration file is required — Vercel reads `package.json` and deploys on every push to the connected branch.

## Vercel Build Settings

| Setting | Value |
|---------|-------|
| Framework | Next.js (auto-detected) |
| Build command | `npm run build` (default) |
| Output directory | `.next` (default) |
| Install command | `npm ci` (default) |
| Node.js version | 22.x (matches local environment) |

## Branch → Environment Mapping

| Branch | Environment |
|--------|-------------|
| `main` | Production |
| Any other branch | Preview URL (auto-generated) |

## Camera API: No Server Configuration Needed

`getUserMedia` and `OffscreenCanvas` are browser-side APIs. No server headers, no CORS config, no additional Vercel settings are required for the camera feature.

The only runtime requirement — HTTPS — is satisfied by Vercel's default TLS on all deployments.

## Smoke Test Checklist (run after each deploy)

- [ ] `/upload` page loads without console errors
- [ ] "Open Camera" button is visible on mobile (`isCameraSupported()` returns true in mobile browsers)
- [ ] Camera permission prompt appears on button tap
- [ ] Viewfinder renders live video after permission granted
- [ ] "Take Photo" captures and proceeds to face-check → report flow
- [ ] "Cancel" clears the camera stream

## No-CI Note

This project has no CI pipeline configured. Tests pass locally (`18/18`). Consider adding a GitHub Actions workflow to run `node --experimental-transform-types --test '__tests__/**/*.test.ts'` on every PR as a future improvement.
