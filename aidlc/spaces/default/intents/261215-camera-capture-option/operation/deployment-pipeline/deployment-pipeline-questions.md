# Deployment Pipeline Questions
# Intent: camera-capture-option
# Stage: deployment-pipeline

---

## Q1. [Operations] Deployment target

No deployment configuration was found in the workspace. Where does the app run?

A. Vercel — push to main, Vercel deploys automatically; HTTPS is on by default.
B. Netlify — push to main, Netlify deploys automatically; HTTPS is on by default.
C. Manual / local only — deployed by running `npm run build && npm run start` locally or on a server.
D. Other hosting (Fly.io, Railway, Render, bare VPS, etc.)
X. Other (please specify)

[Answer]: A

---

## Q2. [Operations] HTTPS confirmation

`getUserMedia` (the camera API) only works on HTTPS origins in production — it fails silently or throws on plain HTTP. Is the production URL HTTPS?

A. Yes — the deployment target ensures HTTPS (Vercel, Netlify, or the team has TLS configured).
B. Not yet — we need to add TLS; camera won't work in production until it is in place.
C. This is localhost only for the hackathon demo — HTTPS is not required for localhost.
X. Other (please specify)

[Answer]: A — Vercel provides HTTPS by default; camera API requirement (getUserMedia needs HTTPS) is satisfied.
