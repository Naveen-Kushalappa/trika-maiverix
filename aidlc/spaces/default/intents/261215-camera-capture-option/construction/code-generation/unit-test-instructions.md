# Unit Test Instructions — camera-capture-option

## Test Framework

Node.js built-in test runner (`node:test` + `node:assert/strict`), using `--experimental-transform-types` for direct TypeScript execution. No additional framework installation required.

## Test Command (unit-scoped)

Run only the new camera utility tests:

```
node --experimental-transform-types --test '__tests__/cameraCapture.test.ts'
```

Run the full suite (new + existing) to verify no regressions:

```
node --experimental-transform-types --test '__tests__/**/*.test.ts'
```

Both commands run from the workspace root as written.

## Expected Coverage

**Minimal strategy (test-after):** 1 verifiable test per requirement + at least 1 happy-path test per new component.

| Test | Requirement |
|------|-------------|
| `isCameraSupported` returns false in Node | FR2.2 |
| `stopStream(null)` does not throw | FR1.7 |
| `stopStream` stops all tracks | FR1.6, NFR3 |
| `openCamera` passes `facingMode: environment` | FR1.2 |
| `captureFrame` returns a Blob | FR1.5 |
| `openCamera` rejects on `NotAllowedError` | FR2.1 |

Target: 6 new tests. Existing 12 assertions remain green (NFR2).

The `app/upload/page.tsx` UI component is not unit-tested here — it uses React, Next.js router, and browser APIs that require React Testing Library + jsdom, which are not installed. The plan's Step 5 full-suite run verifies no regressions in the existing test files.

## Mocking / Stubbing

Use `globalThis` overrides within each test scope to mock browser APIs not available in Node.js. Each test that mocks a global restores it afterwards. Example pattern:

```typescript
test('...', async () => {
  const original = (globalThis as any).navigator;
  (globalThis as any).navigator = { mediaDevices: { getUserMedia: async () => mockStream } };
  try {
    // ... test body
  } finally {
    (globalThis as any).navigator = original;
  }
});
```

## Test Data

No external fixtures needed. All test data is inline (mock MediaStream, mock HTMLVideoElement, mock OffscreenCanvas).
