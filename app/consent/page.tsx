'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CONSENT_NOTICE, clearConsent, giveConsent } from '@/lib/consent';
import { CARD_CLASS, CARD_MAIN_CLASS } from '@/lib/site';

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
    <main className={CARD_MAIN_CLASS}>
      <div className={CARD_CLASS}>
        <h1 className="text-2xl font-semibold tracking-tight">Before you start</h1>

        <ul className="space-y-4" data-testid="consent-notice">
          {CONSENT_NOTICE.map((line) => (
            <li key={line} className="flex items-start gap-3">
              <span
                aria-hidden
                className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-[image:var(--brand-gradient)] text-brand-foreground text-[10px] font-bold flex items-center justify-center"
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
          className="flex h-12 w-full items-center justify-center rounded-full bg-[image:var(--brand-gradient)] text-brand-foreground text-sm font-medium shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-md disabled:translate-y-0 disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed"
        >
          Continue
        </button>
      </div>
    </main>
  );
}
