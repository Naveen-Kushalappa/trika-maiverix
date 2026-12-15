'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { resizeImage } from '@/lib/resizeImage';
import { FACE_CHECK_MESSAGES, QUALITY_MESSAGES } from '@/lib/qualityMessages';
import type { PhotoQualityReason } from '@/lib/qualityMessages';

const MAX_BYTES = 10 * 1024 * 1024;

type Status = 'idle' | 'preview' | 'submitting' | 'error';

export default function UploadPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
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

  async function handleSubmit() {
    if (!file) return;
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
      const res = await fetch('/api/analyze', { method: 'POST', body: form });
      if (!res.ok) throw new Error('server_error');
      const data = await res.json();
      sessionStorage.setItem('df_analysis', JSON.stringify(data));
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
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight">Upload your photo</h1>

        {/* Photo picker / preview */}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isSubmitting}
          className="relative w-full aspect-square rounded-2xl border-2 border-dashed border-zinc-200 bg-zinc-50 hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-zinc-500 flex flex-col items-center justify-center gap-2 transition-colors disabled:opacity-50 overflow-hidden"
        >
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt="Your selected photo"
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <>
              <span className="text-4xl" aria-hidden>📷</span>
              <span className="text-sm text-zinc-500 dark:text-zinc-400">Tap to choose a photo</span>
            </>
          )}
        </button>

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
            className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 space-y-1 dark:bg-red-950 dark:border-red-800"
          >
            <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
            <button
              type="button"
              onClick={() => { setError(null); setStatus(file ? 'preview' : 'idle'); }}
              className="text-xs font-medium text-red-600 dark:text-red-400 underline"
            >
              Try again
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={!file || isSubmitting}
          className="flex h-12 w-full items-center justify-center rounded-full bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200 text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Analysing…' : 'Analyse my skin'}
        </button>

        <p className="text-xs text-zinc-400 dark:text-zinc-500 text-center">
          JPEG or PNG · max 10 MB · front-facing, no filters
        </p>
      </div>
    </main>
  );
}
