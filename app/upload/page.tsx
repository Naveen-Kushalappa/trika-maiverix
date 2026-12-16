'use client';

import { useRef, useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { resizeImage } from '@/lib/resizeImage';
import { FACE_CHECK_MESSAGES, QUALITY_MESSAGES } from '@/lib/qualityMessages';
import { isCameraSupported, openCamera, captureFrame, stopStream } from '@/lib/cameraCapture';
import type { PhotoQualityReason } from '@/lib/qualityMessages';
import { clearConsent, hasConsent } from '@/lib/consent';
import ConsentGuard from '@/app/_components/ConsentGuard';
import Loader from '@/app/_components/Loader';
import { CARD_CLASS, CARD_MAIN_CLASS } from '@/lib/site';
// imported lazily inside handleSpikeLandmarks to avoid bundling MediaPipe Wasm upfront
// landmarker skin analysis imported lazily inside handleSubmit to avoid bundling MediaPipe Wasm upfront

const MAX_BYTES = 10 * 1024 * 1024;

type Status = 'idle' | 'preview' | 'submitting' | 'error' | 'camera';

export default function UploadPage() {
  return (
    <ConsentGuard>
      <UploadContent />
    </ConsentGuard>
  );
}

function UploadContent() {
  const router = useRouter();
  const pathname = usePathname();
  const inputRef = useRef<HTMLInputElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCameraAvailable, setIsCameraAvailable] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsCameraAvailable(isCameraSupported());
  }, []);

  useEffect(() => {
    return () => {
      stopStream(streamRef.current);
    };
  }, []);

  // Returns true when consent is on record; otherwise sends the user to /consent.
  function requireConsent(): boolean {
    let ok = false;
    try {
      ok = hasConsent(sessionStorage);
    } catch {
      ok = false;
    }
    if (!ok) router.replace('/consent');
    return ok;
  }

  function openFileChooser() {
    if (!requireConsent()) return;
    inputRef.current?.click();
  }
  // Revoke the object URL whenever the preview changes or the component
  // unmounts (including soft navigation away) to avoid memory leaks.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  // Flush photo state when arriving at /upload via soft navigation so a stale
  // preview never persists across visits to this page.
  useEffect(() => {
    if (pathname === '/upload') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFile(null);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPreviewUrl(null);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setError(null);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStatus('idle');
    }
  }, [pathname]);

  function handleFile(f: File) {
    if (!requireConsent()) return;
    if (f.size > MAX_BYTES) {
      setError('Photo must be under 10 MB. Please choose a smaller file.');
      setStatus('error');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    setStatus('preview');
    setError(null);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    handleFile(f);
  }

  async function handleOpenCamera() {
    if (!requireConsent()) return;
    try {
      // The <video> only mounts in 'camera' status, so render it before attaching the stream.
      setError(null);
      setStatus('camera');
      await new Promise(requestAnimationFrame);
      streamRef.current = await openCamera(videoRef.current!);
    } catch (e) {
      console.error('openCamera failed', e);
      stopStream(streamRef.current);
      streamRef.current = null;
      const denied = e instanceof DOMException && e.name === 'NotAllowedError';
      setError(
        denied
          ? 'Camera access is blocked. Allow it in your browser settings and try again.'
          : 'Could not open camera. Please check that no other app is using it and try again.',
      );
      setStatus('error');
    }
  }

  async function handleCapturePhoto() {
    try {
      const blob = await captureFrame(videoRef.current!);
      stopStream(streamRef.current);
      streamRef.current = null;
      const f = new File([blob], 'camera-capture.jpg', { type: 'image/jpeg' });
      handleFile(f);
    } catch {
      stopStream(streamRef.current);
      streamRef.current = null;
      setError('Could not capture photo. Please try again.');
      setStatus('error');
    }
  }

  function handleCancelCamera() {
    stopStream(streamRef.current);
    streamRef.current = null;
    setStatus('idle');
  }

  async function handleSubmit() {
    if (!file) return;
    if (!requireConsent()) return;
    setStatus('submitting');
    setError(null);

    // 1. Face check (lazy-loaded — avoids bundling MediaPipe until needed)
    try {
      const { checkFace } = await import('@/lib/faceCheck');
      const faceResult = await checkFace(file);
      if (!faceResult.ok) {
        setError(FACE_CHECK_MESSAGES[faceResult.reason]);
        setStatus('error');
        return;
      }
    } catch {
      setError('Could not check the photo. Please try again.');
      setStatus('error');
      return;
    }

    let skinAnalysis;

    // 1b. Landmarker skin analysis (runs after face check passes)
    try {
      const { analyzeSkinFromFile } = await import('@/lib/faceCheck');
      const { analysis } = await analyzeSkinFromFile(file);
      skinAnalysis = analysis;
      console.log("LandMarker Skin Analysis Result", skinAnalysis);
    } catch (e) {
      console.error('Landmarker skin analysis failed', e);
      // Non-fatal: continue with server-side analysis only
    }

    // 2. Resize client-side
    let blob: Blob;
    try {
      blob = await resizeImage(file);
    } catch {
      setError('Could not process the photo. Please try a different file.');
      setStatus('error');
      return;
    }

    // 3. Upload + handle server-side quality check
    try {
      const form = new FormData();
      form.append('front', blob, 'front.jpg');
      // Consent covers one analysis only: clear it as the request goes out.
      clearConsent(sessionStorage);
      const res = await fetch('/api/analyze', { method: 'POST', body: form });
      if (!res.ok) throw new Error('server_error');
      const data = await res.json();
      sessionStorage.setItem('df_analysis', JSON.stringify(data));
      if (skinAnalysis) {
        sessionStorage.setItem('df_skin_analysis', JSON.stringify(skinAnalysis));
      }
      if (!data.photo_quality?.usable) {
        const reason = data.photo_quality?.reason as PhotoQualityReason | null;
        setError(
          reason && reason in QUALITY_MESSAGES
            ? QUALITY_MESSAGES[reason]
            : 'Your photo could not be used. Please try again with a clearer photo.'
        );
        setStatus('error');
        return;
      }
      router.push('/report');
    } catch {
      setError('Something went wrong. Check your connection and try again.');
      setStatus('error');
    }
  }

  const isSubmitting = status === 'submitting';

  return (
    <main className={CARD_MAIN_CLASS}>
      <div className={CARD_CLASS}>
        <h1 className="text-2xl font-semibold tracking-tight">Upload your photo</h1>

        {status === 'camera' ? (
          /* Camera viewfinder */
          <div className="space-y-3">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              data-testid="camera-viewfinder"
              className="w-full aspect-square rounded-2xl object-cover bg-black"
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleCapturePhoto}
                data-testid="btn-capture"
                className="flex-1 h-12 rounded-lg bg-brand text-brand-foreground text-sm font-semibold shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-md"
              >
                Take Photo
              </button>
              <button
                type="button"
                onClick={handleCancelCamera}
                data-testid="btn-cancel-camera"
                className="flex-1 h-12 rounded-lg border border-sage/50 bg-surface text-brand hover:bg-brand-soft text-sm font-medium transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          /* Photo picker / preview */
          <>
            <button
              type="button"
              onClick={openFileChooser}
              disabled={isSubmitting}
              data-testid="btn-choose-photo"
              className="relative w-full aspect-square rounded-2xl border-2 border-dashed border-zinc-200 bg-zinc-50 hover:border-brand hover:bg-brand-soft dark:border-zinc-700 dark:bg-zinc-900 flex flex-col items-center justify-center gap-3 transition-colors disabled:opacity-50 overflow-hidden"
            >
              {previewUrl ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Your selected photo"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  {isSubmitting && (
                    <div aria-hidden="true" className="absolute inset-0">
                      <div className="absolute inset-0 bg-black/35" />
                      <div
                        className="pointer-events-none absolute inset-x-0 h-0.5 bg-[image:linear-gradient(90deg,transparent,#5eead4,transparent)] shadow-[0_0_16px_3px_#2dd4bf] [animation:scan-line_1.8s_ease-in-out_infinite]"
                        style={{ top: '4%' }}
                      />
                      <div className="absolute inset-x-0 bottom-4 flex items-center justify-center gap-2">
                        <Loader size={14} />
                        <span className="text-xs font-medium tracking-wide text-white">Analysing your skin…</span>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft" aria-hidden>
                    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7 text-brand">
                      <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.3l1-2h6.4l1 2h2.3A1.5 1.5 0 0 1 20 8.5v9A1.5 1.5 0 0 1 18.5 19h-13A1.5 1.5 0 0 1 4 17.5v-9zM12 16a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z" />
                    </svg>
                  </span>
                  <span className="text-sm font-medium text-foreground">Tap to choose a photo</span>
                  <span className="text-xs text-muted">Front-facing, well-lit, no filters</span>
                </>
              )}
            </button>

            {/* Side-by-side upload / camera buttons */}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={openFileChooser}
                disabled={isSubmitting}
                data-testid="btn-upload-photo"
                className="flex-1 h-12 rounded-lg border border-sage/50 bg-surface text-brand hover:bg-brand-soft text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Upload Photo
              </button>
              {isCameraAvailable && (
                <button
                  type="button"
                  onClick={handleOpenCamera}
                  disabled={isSubmitting}
                  data-testid="btn-open-camera"
                  className="flex-1 h-12 rounded-lg border border-sage/50 bg-surface text-brand hover:bg-brand-soft text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Open Camera
                </button>
              )}
            </div>
          </>
        )}

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png"
          className="sr-only"
          onChange={handleFileChange}
          aria-label="Choose a photo"
        />

        {/* Inline error + retry */}
        {error && (
          <div
            role="alert"
            className="rounded-xl bg-accent-soft border border-accent/40 px-4 py-3 space-y-1"
          >
            <p className="text-sm text-accent">{error}</p>
            <button
              type="button"
              onClick={() => { setError(null); setStatus(file ? 'preview' : 'idle'); }}
              className="text-xs font-medium text-accent underline"
            >
              Try again
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={!file || isSubmitting}
          data-testid="btn-submit"
          className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand text-brand-foreground text-sm font-semibold shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-md disabled:translate-y-0 disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed"
        >
          {isSubmitting ? (
            <>
              <Loader size={18} />
              <span>Analysing…</span>
            </>
          ) : (
            'Analyse my skin'
          )}
        </button>

        <p className="text-xs text-muted text-center">
          JPEG or PNG · max 10 MB · front-facing, no filters
        </p>
      </div>
    </main>
  );
}
