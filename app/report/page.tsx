'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CARD_CLASS, CARD_MAIN_CLASS } from '@/lib/site';

type Concern = { type: string; severity: 'mild' | 'moderate' | 'severe'; zones: string[] };

type Analysis = {
  skin_type: string;
  concerns: Concern[];
  sensitivity_flags: string[];
  referral_flag: boolean;
  confidence: string;
  summary: string | null;
};

const SEVERITY_COLOUR: Record<Concern['severity'], string> = {
  mild: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  moderate: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
  severe: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
};

export default function ReportPage() {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem('df_analysis');
    // sessionStorage exists only in the browser, so it is read after mount, not during render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (raw) setAnalysis(JSON.parse(raw));
  }, []);

  if (!analysis) {
    return (
      <main className={CARD_MAIN_CLASS}>
        <p className="text-zinc-500 dark:text-zinc-400 text-sm">
          No analysis found.{' '}
          <Link href="/consent" className="underline">Start over</Link>
        </p>
      </main>
    );
  }

  return (
    <main className={CARD_MAIN_CLASS}>
      <div className={CARD_CLASS}>

        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Your skin report</h1>
          <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">Confidence: {analysis.confidence}</p>
        </div>

        {/* Referral banner */}
        {analysis.referral_flag && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:border-red-800 dark:text-red-400">
            Some signs may need a professional opinion. Please consider seeing a dermatologist.
          </div>
        )}

        {/* Skin type */}
        <section className="rounded-2xl border border-zinc-100 bg-zinc-50 px-5 py-4 space-y-1 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-wide">Skin type</p>
          <p className="text-xl font-semibold capitalize">{analysis.skin_type}</p>
        </section>

        {/* Summary */}
        {analysis.summary && (
          <section className="space-y-1">
            <p className="text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-wide">Summary</p>
            <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">{analysis.summary}</p>
          </section>
        )}

        {/* Concerns */}
        {analysis.concerns.length > 0 && (
          <section className="space-y-3">
            <p className="text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-wide">Concerns</p>
            {analysis.concerns.map((c) => (
              <div key={c.type} className="rounded-xl border border-zinc-100 dark:border-zinc-800 px-4 py-3 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium capitalize">{c.type.replace('_', ' ')}</span>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${SEVERITY_COLOUR[c.severity]}`}>
                    {c.severity}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Zones: {c.zones.map(z => z.replace('_', ' ')).join(', ')}
                </p>
              </div>
            ))}
          </section>
        )}

        {/* Sensitivity */}
        {analysis.sensitivity_flags.length > 0 && analysis.sensitivity_flags[0] !== 'none' && (
          <section className="space-y-1">
            <p className="text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-wide">Sensitivity</p>
            <div className="flex flex-wrap gap-2">
              {analysis.sensitivity_flags.map((f) => (
                <span key={f} className="text-xs bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300 px-2 py-1 rounded-full capitalize">
                  {f}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Disclaimer */}
        <p className="text-xs text-zinc-400 dark:text-zinc-500 text-center pt-2">
          Daily Face gives cosmetic guidance, not a medical diagnosis.
        </p>

        {/* Recommendations */}
        <Link
          href="/recommendations"
          data-testid="recommendations-link"
          className="flex h-11 w-full items-center justify-center rounded-full bg-brand text-sm font-medium text-brand-foreground transition-opacity hover:opacity-90"
        >
          See product recommendations
        </Link>

        {/* Retake */}
        <Link
          href="/consent"
          className="flex h-11 w-full items-center justify-center rounded-full border border-zinc-200 text-sm text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 transition-colors"
        >
          Analyse another photo
        </Link>
      </div>
    </main>
  );
}
