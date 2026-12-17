'use client';

import { useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { resizeImage } from '@/lib/resizeImage';
import { FACE_CHECK_MESSAGES } from '@/lib/qualityMessages';
import { isCameraSupported, openCamera, captureFrame, stopStream } from '@/lib/cameraCapture';
import { readReportSource } from '@/lib/reportRows';
import { browserToAnalysis, chooseAnalysisPath, type BrowserSkin, type BuiltAnalysis } from '@/lib/browserAnalysis';
import { decideAnalyzeOutcome, shouldUseBrowserFallback, type AnalyzeResponseInput } from '@/lib/analyzeOutcome';
import { clearConsent, hasConsent } from '@/lib/consent';
import { clearBrowserAnalysis, PHOTO_KEY } from '@/lib/startOver';
import ConsentGuard from '@/app/_components/ConsentGuard';
import Loader from '@/app/_components/Loader';
import { CARD_CLASS, CARD_MAIN_CLASS } from '@/lib/site';
// imported lazily inside handleSpikeLandmarks to avoid bundling MediaPipe Wasm upfront
// landmarker skin analysis imported lazily inside handleSubmit to avoid bundling MediaPipe Wasm upfront

const MAX_BYTES = 10 * 1024 * 1024;

// With NEXT_PUBLIC_REPORT_SOURCE=browser the browser-side analysis is used and the vision model
// is not called at all (saves its usage). If the browser analysis failed, the model is the backup.
const REPORT_SOURCE = readReportSource(process.env.NEXT_PUBLIC_REPORT_SOURCE);

// The page gives up on /api/analyze after 22 s (the server's own deadline is 18 s).
const ANALYZE_CLIENT_TIMEOUT_MS = 22000;

type Status = 'idle' | 'preview' | 'submitting' | 'error' | 'camera';

function fileToDataUrl(f: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(f);
  });
}

// Which action the amber box offers: the general one resets to the preview, 'retake' asks for
// another photo (the photo was unusable), 'retry' resends the same photo (the analysis failed),
// 'warning' opens the report that is already stored or asks for another photo (a filtered photo, US-3 AC3).
type ErrorKind = 'general' | 'retake' | 'retry' | 'warning';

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
  const [errorKind, setErrorKind] = useState<ErrorKind>('general');
  // The resized photo and the landmarker result of the last attempt, kept so "Try again" can
  // resend them without the face check and without asking for consent again.
  const resizedRef = useRef<Blob | null>(null);
  const skinAnalysisRef = useRef<unknown>(undefined);
  const [isCameraAvailable, setIsCameraAvailable] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');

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
      setErrorKind('general');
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
    resizedRef.current = null;
    skinAnalysisRef.current = undefined;
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
    setStatus('preview');
    setError(null);
    setErrorKind('general');
  }

  // After an unusable or filtered photo: forget it and go back to the start.
  function handleChooseAnother() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    resizedRef.current = null;
    skinAnalysisRef.current = undefined;
    setFile(null);
    setPreviewUrl(null);
    setError(null);
    setErrorKind('general');
    setStatus('idle');
  }

  // After a failed analysis: resend the same resized photo (consent is still valid).
  function handleRetry() {
    const blob = resizedRef.current;
    if (!blob) {
      setError(null);
      setErrorKind('general');
      setStatus(file ? 'preview' : 'idle');
      return;
    }
    if (!requireConsent()) return;
    void sendPhoto(blob, skinAnalysisRef.current);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    handleFile(f);
  }

  async function handleOpenCamera() {
    if (!requireConsent()) return;
    // Opening the camera replaces any photo chosen before, so a cancelled or failed
    // camera can never bring the earlier photo back.
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    resizedRef.current = null;
    skinAnalysisRef.current = undefined;
    setFile(null);
    setPreviewUrl(null);
    setErrorKind('general');
    try {
      // The <video> only mounts in 'camera' status, so render it before attaching the stream.
      setError(null);
      setStatus('camera');
      await new Promise(requestAnimationFrame);
      streamRef.current = await openCamera(videoRef.current!, facingMode);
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

  async function handleFlipCamera() {
    stopStream(streamRef.current);
    streamRef.current = null;
    const nextMode: 'user' | 'environment' = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    try {
      streamRef.current = await openCamera(videoRef.current!, nextMode);
    } catch (e) {
      const name = e instanceof DOMException ? e.name : '';
      if (name === 'NotFoundError' || name === 'NotAllowedError') {
        console.warn('handleFlipCamera: camera not available, reverting to environment', e);
        setFacingMode('environment');
      } else {
        console.error('handleFlipCamera failed', e);
      }
    }
  }

  async function handleSubmit() {
    if (!file) return;
    if (!requireConsent()) return;
    // A new photo is being analysed: drop the previous one's results, edits and photo, so the
    // report can only show this photo and its own results.
    clearBrowserAnalysis();
    setStatus('submitting');
    setError(null);
    setErrorKind('general');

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
    let landmarks: Record<string, { x: number; y: number }[]> | null = null;

    // 1b. Landmarker skin analysis (runs after face check passes)
    try {
      const { analyzeSkinFromFile } = await import('@/lib/faceCheck');
      const { analysis, landmarks: lmResult } = await analyzeSkinFromFile(file);
      skinAnalysis = analysis;

      // Convert FaceLandmarkerResult.faceLandmarks into zone-based landmark records.
      // The report expects: Record<zoneName, {x, y}[]> keyed by zone name using ZONE_LANDMARKS indices.
      if (lmResult.faceLandmarks && lmResult.faceLandmarks.length > 0) {
        const lm = lmResult.faceLandmarks[0]; // first (and only) face
        const zoneLandmarks: Record<string, { x: number; y: number }[]> = {};
        // ZONE_LANDMARKS is available from the same import; we reference its keys.
        for (const zone of ['forehead', 'left_cheek', 'right_cheek', 'under_eyes', 'nose', 'lips', 'chin']) {
          const { ZONE_LANDMARKS, toPersonSide } = await import('@/lib/faceCheck');
          const indices = ZONE_LANDMARKS[zone];
          if (indices) {
            // Keyed by the person's own cheek, like the findings' zones.
            zoneLandmarks[toPersonSide(zone)] = indices
              .map(i => {
                const p = lm[i];
                return p ? { x: p.x, y: p.y } : null;
              })
              .filter((p): p is { x: number; y: number } => p != null);
          }
        }
        landmarks = zoneLandmarks;
        // Persist landmarks to sessionStorage for the report page to read
        sessionStorage.setItem('df_skin_landmarks', JSON.stringify(landmarks));
      }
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

    // 3. Save the resized photo as a data URL in sessionStorage so /report can show it. It is
    //    gone when the tab closes, as the consent notice promises. The resized copy (1024 px JPEG,
    //    a few hundred KB) fits the ~5 MB storage limit; the original (up to 10 MB) would not.
    //    Non-fatal: a full or blocked storage only means the report has no picture.
    try {
      sessionStorage.setItem(PHOTO_KEY, await fileToDataUrl(blob));
    } catch (e) {
      console.error('Could not save the photo for the report', e);
    }

    // 4. Upload + handle the server's answer. Keep the resized photo so a failure can be retried.
    resizedRef.current = blob;
    skinAnalysisRef.current = skinAnalysis;
    await sendPhoto(blob, skinAnalysis);
  }

  // Stores the analysis built from the browser-side result, ends the consent and opens the report.
  // Used by the browser-only mode and by the fallback after a failed photo analysis.
  function finishWithBrowserAnalysis(built: BuiltAnalysis, skinAnalysis: unknown) {
    try {
      sessionStorage.setItem('df_analysis', JSON.stringify(built));
      sessionStorage.setItem('df_skin_analysis', JSON.stringify(skinAnalysis));
      sessionStorage.removeItem('df_edits'); // edits belong to the previous result
    } catch {
      setError('Could not save your result in this browser. Please try again.');
      setErrorKind('general');
      setStatus('error');
      return;
    }
    clearConsent(sessionStorage);
    router.push('/report');
  }

  // Sends the resized photo to /api/analyze and acts on the decision of lib/analyzeOutcome.
  async function sendPhoto(blob: Blob, skinAnalysis: unknown) {
    setStatus('submitting');
    setError(null);
    setErrorKind('general');

    // Browser-only mode: store the analysis built from the face result and make no vision call.
    const chosen = chooseAnalysisPath(REPORT_SOURCE, skinAnalysis as BrowserSkin | undefined);
    if (chosen.path === 'browser') {
      finishWithBrowserAnalysis(chosen.analysis, skinAnalysis);
      return;
    }

    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, ANALYZE_CLIENT_TIMEOUT_MS);

    let input: AnalyzeResponseInput;
    try {
      const form = new FormData();
      form.append('front', blob, 'front.jpg');
      const res = await fetch('/api/analyze', { method: 'POST', body: form, signal: controller.signal });
      try {
        input = { kind: 'response', status: res.status, body: await res.json() };
      } catch {
        input = timedOut ? { kind: 'timeout' } : { kind: 'invalid_body' };
      }
    } catch {
      input = timedOut ? { kind: 'timeout' } : { kind: 'network' };
    } finally {
      clearTimeout(timer);
    }

    const decision = decideAnalyzeOutcome(input);
    // Consent covers one analysis: it is cleared only once the server has answered about the photo.
    if (decision.clearConsent) clearConsent(sessionStorage);

    if (decision.action === 'report') {
      try {
        sessionStorage.setItem('df_analysis', JSON.stringify(decision.store));
        sessionStorage.removeItem('df_edits'); // edits belong to the previous result
        if (skinAnalysis) {
          sessionStorage.setItem('df_skin_analysis', JSON.stringify(skinAnalysis));
        }
      } catch {
        setError('Could not save your result in this browser. Please try again.');
        setErrorKind('general');
        setStatus('error');
        return;
      }
      if (decision.warning !== null) {
        // The result is saved; the person reads the warning and then opens the report.
        setError(decision.warning);
        setErrorKind('warning');
        setStatus('preview');
        return;
      }
      router.push('/report');
      return;
    }

    // Last backup: the photo analysis failed (provider or network, not the photo), but the
    // browser-side analysis exists, so the user gets a result instead of an error.
    if (decision.action === 'error' && shouldUseBrowserFallback(input)) {
      const built = browserToAnalysis(skinAnalysis as BrowserSkin | undefined);
      if (built) {
        finishWithBrowserAnalysis(built, skinAnalysis);
        return;
      }
    }

    setError(decision.message);
    setErrorKind(decision.action === 'retake' ? 'retake' : 'retry');
    setStatus('error');
  }

  const isSubmitting = status === 'submitting';

  return (
    <main className={CARD_MAIN_CLASS}>
      <div className={CARD_CLASS}>
        {/* Hidden while analysing: the answer would open the report after the person had left. */}
        <Link
          href="/consent"
          data-testid="link-back"
          className={`text-sm text-muted hover:text-brand ${isSubmitting ? 'invisible' : ''}`}
        >
          ← Back
        </Link>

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
                onClick={handleFlipCamera}
                data-testid="btn-flip-camera"
                className="flex-1 h-12 rounded-lg border border-sage/50 bg-surface text-brand hover:bg-brand-soft text-sm font-medium transition-colors"
              >
                Flip camera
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
              className="relative w-full aspect-square rounded-2xl border-2 border-dashed border-surface-border bg-surface hover:border-brand hover:bg-brand-soft flex flex-col items-center justify-center gap-3 transition-colors disabled:opacity-50 overflow-hidden"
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

        {/* Inline error or filter warning, with its action */}
        {error && (
          <div
            role="alert"
            className="rounded-xl bg-accent-soft border border-accent/40 px-4 py-3 space-y-1"
          >
            <p className="text-sm text-accent">{error}</p>
            {errorKind === 'retake' ? (
              <button
                type="button"
                onClick={handleChooseAnother}
                data-testid="btn-choose-another"
                className="text-xs font-medium text-accent underline"
              >
                Choose another photo
              </button>
            ) : errorKind === 'retry' ? (
              <button
                type="button"
                onClick={handleRetry}
                data-testid="btn-retry-analysis"
                className="text-xs font-medium text-accent underline"
              >
                Try again
              </button>
            ) : errorKind === 'warning' ? (
              <>
                <button
                  type="button"
                  onClick={() => router.push('/report')}
                  data-testid="btn-continue-report"
                  className="mt-2 h-12 w-full rounded-lg bg-brand text-brand-foreground text-sm font-semibold shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-md"
                >
                  Continue to report
                </button>
                <button
                  type="button"
                  onClick={handleChooseAnother}
                  data-testid="btn-choose-another"
                  className="min-h-11 w-full text-xs font-medium text-accent underline"
                >
                  Choose another photo
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => { setError(null); setStatus(file ? 'preview' : 'idle'); }}
                className="text-xs font-medium text-accent underline"
              >
                Try again
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={!file || isSubmitting || errorKind === 'retake' || errorKind === 'warning'}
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
