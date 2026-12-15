# Test Results — camera-capture-option

## Build Status

| Check | Command | Exit Code | Result |
|-------|---------|-----------|--------|
| TypeScript type check | `node node_modules/typescript/bin/tsc --noEmit` | 0 | ✓ Pass |
| ESLint (new files) | `node node_modules/eslint/bin/eslint.js app/upload/page.tsx lib/cameraCapture.ts` | 0 | ✓ Pass |

**Pre-existing lint errors** (not introduced by this change, outside scope):
- `app/report/page.tsx:28` — `react-hooks/set-state-in-effect`
- `app/upload/guide/page.tsx:39` — `react/no-unescaped-entities`

## Unit Test Results

**Command:** `node --experimental-transform-types --test '__tests__/**/*.test.ts'`

**Exit code:** 0

| # | Test | File | Result |
|---|------|------|--------|
| 1 | isCameraSupported() returns false in Node.js environment | cameraCapture.test.ts | ✓ |
| 2 | stopStream(null) does not throw | cameraCapture.test.ts | ✓ |
| 3 | stopStream stops all tracks on a MediaStream | cameraCapture.test.ts | ✓ |
| 4 | openCamera calls getUserMedia with facingMode environment | cameraCapture.test.ts | ✓ |
| 5 | captureFrame draws image and returns a Blob | cameraCapture.test.ts | ✓ |
| 6 | openCamera rejects when getUserMedia throws NotAllowedError | cameraCapture.test.ts | ✓ |
| 7 | QUALITY_MESSAGES has a message for 'too_dark' | qualityMessages.test.ts | ✓ |
| 8 | QUALITY_MESSAGES has a message for 'blurry' | qualityMessages.test.ts | ✓ |
| 9 | QUALITY_MESSAGES has a message for 'face_not_visible' | qualityMessages.test.ts | ✓ |
| 10 | QUALITY_MESSAGES has a message for 'multiple_faces' | qualityMessages.test.ts | ✓ |
| 11 | QUALITY_MESSAGES has a message for 'filter_detected' | qualityMessages.test.ts | ✓ |
| 12 | FACE_CHECK_MESSAGES has a message for 'no_face' | qualityMessages.test.ts | ✓ |
| 13 | FACE_CHECK_MESSAGES has a message for 'multiple_faces' | qualityMessages.test.ts | ✓ |
| 14 | no scale-up for images smaller than maxPx | resizeImage.test.ts | ✓ |
| 15 | scales landscape down by longest edge (width) | resizeImage.test.ts | ✓ |
| 16 | scales portrait down by longest edge (height) | resizeImage.test.ts | ✓ |
| 17 | image exactly at maxPx passes through unchanged | resizeImage.test.ts | ✓ |
| 18 | never returns a scale above 1 | resizeImage.test.ts | ✓ |

**Total: 18 pass, 0 fail, 0 skip**

## Coverage

No coverage instrumentation configured (project uses Node.js built-in test runner without `--experimental-test-coverage`). The Testing Contract (Minimal strategy, express scope) sets no coverage floor beyond the per-requirement test obligation, which is met.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|-----------|--------|----------|--------|----------|--------------|---------|
| NFR2-tests | Testing Contract — existing suite green | 12 existing pass | 12 pass | Full suite run, 18/18 | Build and Test | Met |
| NFR2-type | Construction phase — no type errors | tsc exit 0 | exit 0 | `tsc --noEmit` output | Build and Test | Met |
| FR1-lint | Code style — no errors in new source | ESLint 0 errors | 0 errors | `eslint app/upload/page.tsx lib/cameraCapture.ts` | Build and Test | Met |
| NFR1-browser | Browser compatibility — getUserMedia API | Runtime test in browser | Not verifiable in Node | Node.js test runner (not a real browser engine) | Deployment | Unverified |

The camera API behavior (getUserMedia, MediaStream, OffscreenCanvas) was verified in Node.js with mocks — not in a real browser engine. NFR1 (browser compatibility) is **Unverified** here and is expected to be validated manually in a real browser after deployment.
