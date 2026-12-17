'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CARD_CLASS, CARD_MAIN_CLASS } from '@/lib/site';
import { buildSkinRows, readReportSource } from '@/lib/reportRows';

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
type SkinAnalysis = {
  skin_type: string;
  skin_color: string;
  acne: { present: boolean; severity: 'mild' | 'moderate' | 'severe'; zones: string[] };
  pores: { present: boolean; severity: 'mild' | 'moderate' | 'severe'; zones: string[] };
  dark_spots: { present: boolean; severity: 'mild' | 'moderate' | 'severe'; zones: string[] };
  redness: { present: boolean; severity: 'mild' | 'moderate' | 'severe'; zones: string[] };
  swellness: { present: boolean; severity: 'mild' | 'moderate' | 'severe'; zones: string[] };
  confidence: 'low' | 'medium' | 'high';
};

// Which result comes first: the AI result (default) or the browser-side analysis. A public,
// non-secret display flag, set with NEXT_PUBLIC_REPORT_SOURCE=browser.
const REPORT_SOURCE = readReportSource(process.env.NEXT_PUBLIC_REPORT_SOURCE);

// Concern types already shown as a row of the Skin analysis section.
const ROWED_TYPES = ['acne', 'enlarged_pores', 'dark_spots', 'pigmentation', 'redness'];

const SEVERITY_COLOUR: Record<Concern['severity'], string> = {
  mild: 'bg-brand-soft text-brand',
  moderate: 'bg-accent-soft text-accent',
  severe: 'bg-accent-soft text-accent border border-accent/40',
};

function zoneLabel(zones: string[]): string {
  if (zones.length === 0) return '';
  return zones.map(z => z.replace(/_/g, ' ')).join(', ');
}

export default function ReportPage() {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [skinAnalysis, setSkinAnalysis] = useState<SkinAnalysis | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem('df_analysis');
    // sessionStorage exists only in the browser, so it is read after mount, not during render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (raw) setAnalysis(JSON.parse(raw));
  }, []);

  useEffect(() => {
    const raw = sessionStorage.getItem('df_skin_analysis');
    // Read after mount for the same reason as df_analysis above.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (raw) setSkinAnalysis(JSON.parse(raw));
  }, []);

  const otherConcerns = (analysis?.concerns ?? []).filter((c) => !ROWED_TYPES.includes(c.type));
  const skinRows = buildSkinRows(analysis ? analysis.concerns : null, skinAnalysis, REPORT_SOURCE);
  // The headline (skin type, confidence) follows the same order as the rows.
  const headline = REPORT_SOURCE === 'browser' && skinAnalysis ? skinAnalysis : (analysis ?? skinAnalysis);

  // The AI result is the report. The browser-side face analysis is only a fallback for when
  // there is no AI result, so the two can never disagree on screen.
  if (!analysis && !skinAnalysis) {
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
          <p className="text-xs text-muted mt-1">Confidence: {headline?.confidence}</p>
        </div>

        {/* Referral banner */}
        {analysis?.referral_flag && (
          <div className="rounded-xl bg-accent-soft border border-accent/40 px-4 py-3 text-sm text-accent">
            Some signs may need a professional opinion. Please consider seeing a dermatologist.
          </div>
        )}

        {/* Skin type */}
        <section className="rounded-xl border border-surface-border bg-surface px-5 py-4 space-y-1 shadow-sm">
          <p className="text-xs font-medium text-muted uppercase tracking-wide">Skin type</p>
          <p className="text-xl font-semibold capitalize">{headline?.skin_type}</p>
        </section>

        {/* Skin analysis rows: the AI result first; the browser-side analysis fills what the AI
            cannot say (skin colour, swellness) and is the whole source when there is no AI result. */}
        <section className="space-y-4" data-testid="skin-analysis">
          <p className="text-xs font-medium text-muted uppercase tracking-wide">Skin analysis</p>

          {skinRows.skinColor && (
            <div className="flex items-center justify-between space-x-3">
              <p className="text-sm font-medium text-muted">Skin color</p>
              <div className="rounded-lg border border-surface-border bg-surface px-3 py-2 text-xl font-semibold">
                {skinRows.skinColor}
              </div>
            </div>
          )}

          {skinRows.rows.map((row) =>
            row.state.kind === 'unknown' ? null : (
              <div key={row.key} className="flex items-center justify-between space-x-3">
                <p className="text-sm font-medium text-muted">{row.label}</p>
                {row.state.kind === 'found' ? (
                  <div className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${SEVERITY_COLOUR[row.state.severity]}`}>
                    <span className="font-medium capitalize">{row.state.severity}</span>
                    {zoneLabel(row.state.zones)}
                  </div>
                ) : (
                  <p className="text-xs text-muted">None detected</p>
                )}
              </div>
            ),
          )}
        </section>

        {/* Summary */}
        {analysis?.summary && (
          <section className="space-y-1">
            <p className="text-xs font-medium text-muted uppercase tracking-wide">Summary</p>
            <p className="text-sm text-foreground leading-relaxed">{analysis.summary}</p>
          </section>
        )}

        {/* Concerns */}
        {analysis && otherConcerns.length > 0 && (
          <section className="space-y-3">
            <p className="text-xs font-medium text-muted uppercase tracking-wide">Concerns</p>
            {otherConcerns.map((c) => (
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
        {analysis && analysis.sensitivity_flags.length > 0 && analysis.sensitivity_flags[0] !== 'none' && (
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

        {/* Recommendations: they need the AI result */}
        {analysis && (
          <Link
            href="/recommendations"
            data-testid="recommendations-link"
            className="flex h-11 w-full items-center justify-center rounded-full bg-brand text-sm font-medium text-brand-foreground transition-opacity hover:opacity-90"
          >
            See product recommendations
          </Link>
        )}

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
