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

// Ingredient & Status Pills per the brand guide: 10%-opacity tinted fill,
// solid brand text for a safe/standard reading, accent (amber) for a
// clash/warning reading. Severe reuses the accent tint with a visible
// border so it reads as the strongest of the three without a fourth colour.
const SEVERITY_COLOUR: Record<Concern['severity'], string> = {
  mild: 'bg-brand-soft text-brand',
  moderate: 'bg-accent-soft text-accent',
  severe: 'bg-accent-soft text-accent border border-accent/40',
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
        <p className="text-muted text-sm">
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
          <p className="text-xs text-muted mt-1">Confidence: {analysis.confidence}</p>
        </div>

        {/* Referral banner */}
        {analysis.referral_flag && (
          <div className="rounded-xl bg-accent-soft border border-accent/40 px-4 py-3 text-sm text-accent">
            Some signs may need a professional opinion. Please consider seeing a dermatologist.
          </div>
        )}

        {/* Skin type */}
        <section className="rounded-xl border border-surface-border bg-surface px-5 py-4 space-y-1 shadow-sm">
          <p className="text-xs font-medium text-muted uppercase tracking-wide">Skin type</p>
          <p className="text-xl font-semibold capitalize">{analysis.skin_type}</p>
        </section>

        {/* Summary */}
        {analysis.summary && (
          <section className="space-y-1">
            <p className="text-xs font-medium text-muted uppercase tracking-wide">Summary</p>
            <p className="text-sm text-foreground leading-relaxed">{analysis.summary}</p>
          </section>
        )}

        {/* Concerns */}
        {analysis.concerns.length > 0 && (
          <section className="space-y-3">
            <p className="text-xs font-medium text-muted uppercase tracking-wide">Concerns</p>
            {analysis.concerns.map((c) => (
              <div key={c.type} className="rounded-xl border border-surface-border bg-surface px-4 py-3 space-y-1 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium capitalize">{c.type.replace('_', ' ')}</span>
                  <span className={`text-xs font-medium uppercase tracking-wide px-2 py-0.5 rounded-full ${SEVERITY_COLOUR[c.severity]}`}>
                    {c.severity}
                  </span>
                </div>
                <p className="text-xs text-muted">
                  Zones: {c.zones.map(z => z.replace('_', ' ')).join(', ')}
                </p>
              </div>
            ))}
          </section>
        )}

        {/* Sensitivity */}
        {analysis.sensitivity_flags.length > 0 && analysis.sensitivity_flags[0] !== 'none' && (
          <section className="space-y-1">
            <p className="text-xs font-medium text-muted uppercase tracking-wide">Sensitivity</p>
            <div className="flex flex-wrap gap-2">
              {analysis.sensitivity_flags.map((f) => (
                <span key={f} className="text-xs border border-sage/50 text-foreground px-2 py-1 rounded-full capitalize">
                  {f}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* Disclaimer */}
        <p className="text-xs text-muted text-center pt-2">
          Daily Face gives cosmetic guidance, not a medical diagnosis.
        </p>

        {/* Retake */}
        <Link
          href="/consent"
          className="flex h-11 w-full items-center justify-center rounded-lg border border-sage/50 bg-surface text-sm text-brand hover:bg-brand-soft transition-colors"
        >
          Analyse another photo
        </Link>
      </div>
    </main>
  );
}
