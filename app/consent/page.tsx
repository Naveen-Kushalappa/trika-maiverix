'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CONSENT_NOTICE, clearConsent, giveConsent } from '@/lib/consent';
import { CARD_CLASS, CARD_MAIN_CLASS } from '@/lib/site';

const REPORT_NOTICE = [
  'It is cosmetic guidance about your skin type and visible concerns.',
  'It is not a medical diagnosis or medical advice.',
  'It is created by AI and may not always be accurate.',
];

export default function ConsentPage() {
  const router = useRouter();
  const [agreedAge, setAgreedAge] = useState(false);
  const [agreedOwnPhoto, setAgreedOwnPhoto] = useState(false);
  const [agreedProcess, setAgreedProcess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Arriving here starts a fresh consent: drop any earlier one.
  useEffect(() => {
    clearConsent(sessionStorage);
  }, []);

  function handleContinue() {
    if (!agreedAge || !agreedOwnPhoto || !agreedProcess) return;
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

        <div>
          <h2 className="text-sm font-semibold text-foreground">What we do with your photo</h2>
          <ul className="mt-3 space-y-4" data-testid="consent-notice">
            {CONSENT_NOTICE.map((line) => (
              <li key={line} className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-brand text-brand-foreground text-[10px] font-bold flex items-center justify-center"
                >
                  ✓
                </span>
                <span className="text-sm text-foreground">{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-foreground">What your report is, and is not</h2>
          <ul className="mt-3 space-y-4">
            {REPORT_NOTICE.map((line) => (
              <li key={line} className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-brand text-brand-foreground text-[10px] font-bold flex items-center justify-center"
                >
                  ✓
                </span>
                <span className="text-sm text-foreground">{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <label className="flex items-start gap-3 text-sm text-foreground">
            <input
              type="checkbox"
              checked={agreedAge}
              onChange={(e) => setAgreedAge(e.target.checked)}
              data-testid="consent-checkbox-age"
              className="mt-0.5 h-5 w-5 shrink-0 accent-brand"
            />
            <span>I am 18 years or older.</span>
          </label>

          <label className="flex items-start gap-3 text-sm text-foreground">
            <input
              type="checkbox"
              checked={agreedOwnPhoto}
              onChange={(e) => setAgreedOwnPhoto(e.target.checked)}
              data-testid="consent-checkbox-own-photo"
              className="mt-0.5 h-5 w-5 shrink-0 accent-brand"
            />
            <span>The photo I upload will be of my own face.</span>
          </label>

          <label className="flex items-start gap-3 text-sm text-foreground">
            <input
              type="checkbox"
              checked={agreedProcess}
              onChange={(e) => setAgreedProcess(e.target.checked)}
              data-testid="consent-checkbox-process"
              className="mt-0.5 h-5 w-5 shrink-0 accent-brand"
            />
            <span>
              I agree to DailyFace processing my photo as described above, and I have read the Privacy
              Policy, Terms &amp; Conditions and Disclaimer.
            </span>
          </label>
        </div>

        {error && (
          <p role="alert" className="text-sm text-accent">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={handleContinue}
          disabled={!agreedAge || !agreedOwnPhoto || !agreedProcess}
          data-testid="consent-continue"
          className="flex h-12 w-full items-center justify-center rounded-lg bg-brand text-brand-foreground text-sm font-semibold shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-md disabled:translate-y-0 disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed"
        >
          Continue
        </button>

        <p className="text-xs text-foreground/60">
          We will ask for your consent again for each new photo. You can close this page at any time.
        </p>
      </div>
    </main>
  );
}
