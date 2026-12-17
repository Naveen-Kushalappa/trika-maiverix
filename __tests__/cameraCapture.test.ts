import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isCameraSupported,
  openCamera,
  captureFrame,
  stopStream,
} from '../lib/cameraCapture.ts';

// Test 1: isCameraSupported returns false in Node.js (no navigator.mediaDevices)
test('isCameraSupported() returns false in Node.js environment', () => {
  // Node.js has no navigator.mediaDevices — the guard in isCameraSupported
  // must catch both missing navigator and missing mediaDevices.
  const result = isCameraSupported();
  assert.equal(result, false);
});

// Test 2: stopStream(null) does not throw
test('stopStream(null) does not throw', () => {
  assert.doesNotThrow(() => stopStream(null));
});

// Test 3: stopStream calls stop() on each track
test('stopStream stops all tracks on a MediaStream', () => {
  const stopped: string[] = [];
  const mockTrack = (id: string) => ({
    stop() { stopped.push(id); },
  });
  const mockStream = {
    getTracks() {
      return [mockTrack('video'), mockTrack('audio')];
    },
  } as unknown as MediaStream;

  stopStream(mockStream);
  assert.deepEqual(stopped, ['video', 'audio']);
});

// Test 4: openCamera calls getUserMedia with facingMode: 'environment'
test('openCamera calls getUserMedia with facingMode environment', async () => {
  const originalDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');

  let capturedConstraints: MediaStreamConstraints | undefined;
  const mockTrack = { stop() {} };
  const mockStream = {
    getTracks() { return [mockTrack]; },
  } as unknown as MediaStream;

  const mockVideoEl = {
    srcObject: null as unknown,
    play(): Promise<void> { return Promise.resolve(); },
  } as unknown as HTMLVideoElement;

  Object.defineProperty(globalThis, 'navigator', {
    value: {
      mediaDevices: {
        getUserMedia(constraints: MediaStreamConstraints) {
          capturedConstraints = constraints;
          return Promise.resolve(mockStream);
        },
      },
    },
    writable: true,
    configurable: true,
  });

  try {
    const stream = await openCamera(mockVideoEl);
    assert.equal(stream, mockStream, 'should return the stream from getUserMedia');
    assert.deepEqual(
      (capturedConstraints?.video as MediaTrackConstraints)?.facingMode,
      'environment',
      'should request the rear-facing camera'
    );
    assert.equal(capturedConstraints?.audio, false, 'should not request audio');
    assert.equal(mockVideoEl.srcObject, mockStream, 'should set srcObject on the video element');
  } finally {
    if (originalDescriptor) {
      Object.defineProperty(globalThis, 'navigator', originalDescriptor);
    }
  }
});

// Test 4b: openCamera passes facingMode 'user' when specified
test('openCamera calls getUserMedia with facingMode user when specified', async () => {
  const calls: MediaStreamConstraints[] = [];
  const fakeStream = { getTracks: () => [] } as unknown as MediaStream;
  const origMedia = globalThis.navigator?.mediaDevices;
  try {
    Object.defineProperty(globalThis, 'navigator', {
      value: {
        mediaDevices: {
          getUserMedia(c: MediaStreamConstraints) {
            calls.push(c);
            return Promise.resolve(fakeStream);
          },
        },
      },
      configurable: true,
    });
    const video = { srcObject: null, play: () => Promise.resolve() } as unknown as HTMLVideoElement;
    await openCamera(video, 'user');
    assert.deepEqual(calls[0], { video: { facingMode: 'user' }, audio: false });
  } finally {
    if (origMedia !== undefined) {
      Object.defineProperty(globalThis, 'navigator', { value: { mediaDevices: origMedia }, configurable: true });
    }
  }
});

// Test 5: captureFrame draws the video frame and returns a Blob
test('captureFrame draws image and returns a Blob', async () => {
  const original = (globalThis as Record<string, unknown>).OffscreenCanvas;

  let drawImageCalled = false;
  const mockBlob = new Blob(['fake-jpeg'], { type: 'image/jpeg' });

  const mockCtx = {
    drawImage(_source: unknown, _x: number, _y: number, _w: number, _h: number) {
      drawImageCalled = true;
    },
  };

  const mockCanvas = {
    getContext(_type: string) { return mockCtx; },
    convertToBlob(_opts: ImageEncodeOptions) { return Promise.resolve(mockBlob); },
  };

  (globalThis as Record<string, unknown>).OffscreenCanvas = function (
    _w: number,
    _h: number
  ) {
    return mockCanvas;
  };

  const mockVideoEl = {
    videoWidth: 1280,
    videoHeight: 720,
  } as unknown as HTMLVideoElement;

  try {
    const blob = await captureFrame(mockVideoEl);
    assert.equal(drawImageCalled, true, 'should call drawImage on the canvas context');
    assert.equal(blob, mockBlob, 'should return the blob from convertToBlob');
  } finally {
    (globalThis as Record<string, unknown>).OffscreenCanvas = original;
  }
});

// Test 6: openCamera rejects when getUserMedia throws NotAllowedError
test('openCamera rejects when getUserMedia throws NotAllowedError', async () => {
  const originalDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');

  const notAllowed = Object.assign(new Error('Permission denied'), {
    name: 'NotAllowedError',
  });

  Object.defineProperty(globalThis, 'navigator', {
    value: {
      mediaDevices: {
        getUserMedia() {
          return Promise.reject(notAllowed);
        },
      },
    },
    writable: true,
    configurable: true,
  });

  const mockVideoEl = {
    srcObject: null,
    play() { return Promise.resolve(); },
  } as unknown as HTMLVideoElement;

  try {
    await assert.rejects(
      () => openCamera(mockVideoEl),
      (err: Error) => err.name === 'NotAllowedError'
    );
  } finally {
    if (originalDescriptor) {
      Object.defineProperty(globalThis, 'navigator', originalDescriptor);
    }
  }
});
