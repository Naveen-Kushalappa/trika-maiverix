/**
 * Camera capture utilities for Daily Face.
 * All functions are safe to import in SSR contexts — browser API checks guard
 * against execution in Node.js.
 */

/** Returns true only when navigator.mediaDevices.getUserMedia is callable. */
export function isCameraSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices?.getUserMedia === 'function'
  );
}

/**
 * Requests a camera stream using the given facing mode, attaches it to videoEl,
 * and starts playback. Defaults to the rear-facing camera. Returns the MediaStream
 * so the caller can stop it later.
 */
export async function openCamera(
  videoEl: HTMLVideoElement,
  facingMode: 'user' | 'environment' = 'environment',
): Promise<MediaStream> {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode },
    audio: false,
  });
  videoEl.srcObject = stream;
  await videoEl.play();
  return stream;
}

/**
 * Draws the current video frame to an OffscreenCanvas and returns a JPEG Blob.
 * Falls back to 640×480 when the video element reports 0 for its dimensions.
 */
export async function captureFrame(videoEl: HTMLVideoElement): Promise<Blob> {
  const width = videoEl.videoWidth || 640;
  const height = videoEl.videoHeight || 480;
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D;
  ctx.drawImage(videoEl, 0, 0, width, height);
  const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.92 });
  return blob;
}

/** Stops all tracks on the stream. Safe to call with null. */
export function stopStream(stream: MediaStream | null): void {
  stream?.getTracks().forEach(t => t.stop());
}
