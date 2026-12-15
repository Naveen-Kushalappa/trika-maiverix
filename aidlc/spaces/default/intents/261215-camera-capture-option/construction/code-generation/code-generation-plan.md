## Summary

- Builds: camera capture option alongside file upload on `/upload` using `getUserMedia`
- Touches: `lib/cameraCapture.ts` (new), `app/upload/page.tsx` (modified), `__tests__/cameraCapture.test.ts` (new)
- Tests: 6 unit tests for `lib/cameraCapture.ts` (happy-path + 2 error cases)

---

# Code Generation Plan — camera-capture-option

**Traceability:** FR1 (FR1.1–FR1.7), FR2 (FR2.1–FR2.3), NFR1–NFR3

## Plan Steps

### Step 1: Verify test runner
- [x] Run `node --experimental-transform-types --test '__tests__/**/*.test.ts'` and confirm existing 12 assertions pass (baseline green)
- Traces to: NFR2 (existing pipeline unchanged)

### Step 2: Create `lib/cameraCapture.ts`
- [x] Export `isCameraSupported(): boolean` — returns `true` when `navigator.mediaDevices.getUserMedia` is a function; safe to call in SSR (checks `typeof navigator`)
- [x] Export `async openCamera(videoEl: HTMLVideoElement): Promise<MediaStream>` — calls `getUserMedia({ video: { facingMode: 'environment' }, audio: false })`, sets `videoEl.srcObject`, calls `videoEl.play()`, returns the stream
- [x] Export `async captureFrame(videoEl: HTMLVideoElement): Promise<Blob>` — creates `OffscreenCanvas` sized to `videoEl.videoWidth × videoEl.videoHeight` (fallback 640×480), draws the video frame, returns `convertToBlob({ type: 'image/jpeg', quality: 0.92 })`
- [x] Export `stopStream(stream: MediaStream | null): void` — calls `stream?.getTracks().forEach(t => t.stop())`
- Traces to: FR1.2, FR1.5, FR1.6, FR2.2, NFR3

### Step 3: Modify `app/upload/page.tsx`
- [x] Extend `Status` union: `'idle' | 'preview' | 'submitting' | 'error' | 'camera'`
- [x] Add `streamRef = useRef<MediaStream | null>(null)` and `videoRef = useRef<HTMLVideoElement | null>(null)`
- [x] Add `useEffect` cleanup: on unmount, call `stopStream(streamRef.current)`
- [x] Extract shared `handleFile(f: File)` from existing `handleFileChange` logic (size check, preview URL, state transition); update `handleFileChange` to call it
- [x] Add `isCameraAvailable` state (boolean, initialised via `useEffect` calling `isCameraSupported()`); hide "Open Camera" button when false
- [x] Add `handleOpenCamera()`: calls `openCamera(videoRef.current!)`, stores stream in `streamRef`, transitions to `status === 'camera'`; on error sets inline error message and stays in idle
- [x] Add `handleCapturePhoto()`: calls `captureFrame(videoRef.current!)`, then `stopStream(streamRef.current)`, resets `streamRef.current = null`, wraps blob in `new File([blob], 'camera-capture.jpg', { type: 'image/jpeg' })`, calls `handleFile(f)`
- [x] Add `handleCancelCamera()`: calls `stopStream(streamRef.current)`, resets `streamRef.current = null`, transitions to `'idle'`
- [x] Render two side-by-side buttons when `status !== 'camera'` and no preview: "Upload Photo" (triggers `inputRef.current?.click()`) and "Open Camera" (calls `handleOpenCamera()`); hide "Open Camera" when `!isCameraAvailable`
- [x] When `status === 'camera'`: render `<video ref={videoRef} autoPlay playsInline muted className="..." />` (full-width), a "Take Photo" shutter button, and a "Cancel" link/button; hide the file-input area
- [x] On camera error (permission denied → FR2.1; stream interrupted → FR2.3): set `error` state and transition to `'error'`; keep "Upload Photo" available
- [x] Add `data-testid` attributes: `data-testid="btn-upload-photo"`, `data-testid="btn-open-camera"`, `data-testid="camera-viewfinder"`, `data-testid="btn-capture"`, `data-testid="btn-cancel-camera"`
- Traces to: FR1.1, FR1.3, FR1.4, FR1.5, FR1.6, FR1.7, FR2.1, FR2.2, FR2.3, NFR1, NFR3

### Step 4: Write `__tests__/cameraCapture.test.ts` and run
- [x] Test 1: `isCameraSupported()` returns `false` in Node.js environment (no `navigator.mediaDevices`) — covers FR2.2
- [x] Test 2: `stopStream(null)` does not throw — covers FR1.7 (cancel safe)
- [x] Test 3: `stopStream(stream)` calls `.stop()` on each track — covers FR1.6, NFR3
- [x] Test 4: `openCamera` calls `getUserMedia` with `{ facingMode: 'environment' }` — covers FR1.2 (mock `navigator.mediaDevices`)
- [x] Test 5: `captureFrame` calls `drawImage` and returns a `Blob` — covers FR1.5 (mock `OffscreenCanvas` + `HTMLVideoElement`)
- [x] Test 6: `openCamera` rejects when `getUserMedia` throws `NotAllowedError` — covers FR2.1
- [x] Run `node --experimental-transform-types --test '__tests__/cameraCapture.test.ts'` and confirm all 6 pass
- Traces to: FR1.2, FR1.5, FR1.6, FR1.7, FR2.1, FR2.2, NFR3

### Step 5: Confirm full suite still green
- [x] Run `node --experimental-transform-types --test '__tests__/**/*.test.ts'` — confirm all tests pass (original 12 + new 6 = 18 total)
- Traces to: NFR2 (existing pipeline unchanged)

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "express",
  "test_strategy": "minimal",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:cff7d75ead70300a3346098ff62caa3129571437ff17d6c28091c2ae9e854e86",
  "contract_sha256": "sha256:8dc162b647d4a0393008077356256bc796702bc876b60dcef87cbd9e02362c9f"
}
```
