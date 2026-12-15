'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CONSENT_NOTICE, clearConsent, giveConsent } from '@/lib/consent';

export default function ConsentPage() {
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Arriving here starts a fresh consent: drop any earlier one.
  useEffect(() => {
    clearConsent(sessionStorage);
  }, []);

  function handleContinue() {
    if (!agreed) return;
    try {
      giveConsent(sessionStorage);
    } catch {
      setError('Could not record your agreement. Please check your browser settings and try again.');
      return;
    }
    router.push('/upload/guide');
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight">Before you start</h1>

        <ul className="space-y-4" data-testid="consent-notice">
          {CONSENT_NOTICE.map((line) => (
            <li key={line} className="flex items-start gap-3">
              <span
                aria-hidden
                className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-[10px] font-bold flex items-center justify-center"
              >
                ✓
              </span>
              <span className="text-sm text-zinc-700 dark:text-zinc-300">{line}</span>
            </li>
          ))}
        </ul>

        <label className="flex items-start gap-3 text-sm text-zinc-900 dark:text-zinc-100">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            data-testid="consent-checkbox"
            className="mt-0.5 h-5 w-5 shrink-0"
          />
          <span>I agree</span>
        </label>

        {error && (
          <p role="alert" className="text-sm text-red-700 dark:text-red-400">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={handleContinue}
          disabled={!agreed}
          data-testid="consent-continue"
          className="flex h-12 w-full items-center justify-center rounded-full bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200 text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Continue
        </button>
      </div>
    </main>
  );
}
