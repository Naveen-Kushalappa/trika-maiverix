'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CARD_CLASS, CARD_MAIN_CLASS } from '@/lib/site';
import { buildSkinRows, readReportSource, reportConcerns } from '@/lib/reportRows';
import { SKIN_TYPES, type SkinType } from '@/lib/catalogue';
import {
  ALLERGENS,
  EDITS_KEY,
  applyEdits,
  hasEdits,
  readEdits,
  type AllergenId,
  type UserEdits,
} from '@/lib/userEdits';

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

function concernLabel(type: string): string {
  return type === 'swellness' ? 'swelling' : type.replace(/_/g, ' ');
}

export default function ReportPage() {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [skinAnalysis, setSkinAnalysis] = useState<SkinAnalysis | null>(null);
  // What the user changed (skin type, wrong concerns, allergies); saved for the recommendations page.
  const [edits, setEdits] = useState<UserEdits>({ removed_concerns: [], allergies: [] });
  const [draft, setDraft] = useState<UserEdits | null>(null); // non-null while the edit panel is open
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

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

  useEffect(() => {
    // Read after mount for the same reason as df_analysis above.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEdits(readEdits(sessionStorage.getItem(EDITS_KEY)));
  }, []);

  useEffect(() => {
    // The upload page saves the analysed photo as a data URL under df_skin_image.
    let url: string | null = null;
    try {
      url = localStorage.getItem('df_skin_image');
    } catch {
      url = null;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (url) setPhotoUrl(url);
  }, []);

  function saveEdits(next: UserEdits) {
    setEdits(next);
    setDraft(null);
    try {
      if (hasEdits(next)) sessionStorage.setItem(EDITS_KEY, JSON.stringify(next));
      else sessionStorage.removeItem(EDITS_KEY);
    } catch {
      // The edits still show on this page; they just will not reach the next one.
    }
  }

  // The report shows the analysis with the user's edits applied (the same view the products use).
  const shown = analysis ? applyEdits(analysis, edits) : null;
  const skinRows = buildSkinRows(shown ? shown.concerns : null, skinAnalysis, REPORT_SOURCE);
  // The row findings plus the concerns without a row, only the most serious level present:
  // severe, else moderate, else mild.
  const concerns = reportConcerns(skinRows.rows, (shown?.concerns ?? []).filter((c) => !ROWED_TYPES.includes(c.type)));
  // The headline (skin type, confidence) follows the same order as the rows.
  const headline = REPORT_SOURCE === 'browser' && skinAnalysis ? skinAnalysis : (shown ?? skinAnalysis);
  const skinTypeEdited = edits.skin_type !== undefined && !(REPORT_SOURCE === 'browser' && skinAnalysis);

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

        {/* Analysed photo */}
        {photoUrl && (
          <div className="relative w-full aspect-square overflow-hidden rounded-2xl border border-surface-border bg-surface shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoUrl}
              alt="The photo you uploaded for analysis"
              data-testid="report-photo"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
        )}

        {/* Referral banner */}
        {analysis?.referral_flag && (
          <div className="rounded-xl bg-accent-soft border border-accent/40 px-4 py-3 text-sm text-accent">
            Some signs may need a professional opinion. Please consider seeing a dermatologist.
          </div>
        )}

        {/* Skin type */}
        <section className="rounded-xl border border-surface-border bg-surface px-5 py-4 space-y-1 shadow-sm">
          <p className="text-xs font-medium text-muted uppercase tracking-wide">Skin type</p>
          <p className="text-xl font-semibold capitalize" data-testid="skin-type">
            {headline?.skin_type}
            {skinTypeEdited && (
              <span className="ml-2 text-xs font-normal normal-case text-muted">(edited by you)</span>
            )}
          </p>
          {analysis && (
            <p className="text-xs text-muted">
              One photo can be misleading, for example after sweating or washing your face.
            </p>
          )}
        </section>

        {/* Edit and allergies: only with an AI result, because products are matched from it. */}
        {analysis && draft === null && (
          <section className="space-y-3" data-testid="your-details">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium text-muted uppercase tracking-wide">Your details</p>
              <button
                type="button"
                data-testid="edit-button"
                onClick={() =>
                  setDraft({
                    ...edits,
                    removed_concerns: [...edits.removed_concerns],
                    allergies: [...edits.allergies],
                  })
                }
                className="min-h-11 rounded-full border border-sage/50 px-4 text-sm font-medium text-brand hover:bg-brand-soft"
              >
                Edit details and allergies
              </button>
            </div>
            {edits.allergies.length > 0 ? (
              <div className="flex flex-wrap gap-2" data-testid="allergy-pills">
                {edits.allergies.map((id) => (
                  <span key={id} className="rounded-full bg-accent-soft px-2 py-1 text-xs text-accent">
                    No {ALLERGENS.find((a) => a.id === id)?.label}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted">No allergies flagged. Products are not filtered for allergies yet.</p>
            )}
            {edits.removed_concerns.length > 0 && (
              <p className="text-xs text-muted">
                Removed by you: {edits.removed_concerns.map((c) => c.replace(/_/g, ' ')).join(', ')}
              </p>
            )}
          </section>
        )}

        {analysis && draft !== null && (
          <section
            className="space-y-5 rounded-xl border border-surface-border bg-surface px-5 py-4 shadow-sm"
            data-testid="edit-panel"
          >
            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-muted uppercase tracking-wide">Skin type</legend>
              <div className="flex flex-wrap gap-2">
                {(SKIN_TYPES as readonly SkinType[]).map((t) => {
                  const active = (draft.skin_type ?? analysis.skin_type) === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={active}
                      data-testid={`skin-type-${t}`}
                      onClick={() => setDraft((d) => d && { ...d, skin_type: t })}
                      className={`min-h-11 rounded-full border px-4 text-sm capitalize ${
                        active
                          ? 'border-brand bg-brand text-brand-foreground'
                          : 'border-sage/50 text-brand hover:bg-brand-soft'
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-muted">Found from your photo: {analysis.skin_type}.</p>
            </fieldset>

            {analysis.concerns.length > 0 && (
              <fieldset className="space-y-2">
                <legend className="text-xs font-medium text-muted uppercase tracking-wide">
                  Concerns found (untick any that are wrong)
                </legend>
                {[...new Set(analysis.concerns.map((c) => c.type))].map((type) => (
                  <label key={type} className="flex min-h-11 items-center gap-3 text-sm capitalize">
                    <input
                      type="checkbox"
                      data-testid={`concern-${type}`}
                      checked={!draft.removed_concerns.includes(type)}
                      onChange={(e) => {
                        const keep = e.target.checked;
                        setDraft(
                          (d) =>
                            d && {
                              ...d,
                              removed_concerns: keep
                                ? d.removed_concerns.filter((c) => c !== type)
                                : d.removed_concerns.includes(type)
                                  ? d.removed_concerns
                                  : [...d.removed_concerns, type],
                            },
                        );
                      }}
                      className="h-5 w-5 accent-brand"
                    />
                    {type.replace(/_/g, ' ')}
                  </label>
                ))}
              </fieldset>
            )}

            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-muted uppercase tracking-wide">
                Allergies (products with these are left out)
              </legend>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                {ALLERGENS.map((a) => (
                  <label key={a.id} className="flex min-h-11 items-center gap-3 text-sm">
                    <input
                      type="checkbox"
                      data-testid={`allergy-${a.id}`}
                      checked={draft.allergies.includes(a.id as AllergenId)}
                      onChange={(e) => {
                        const flag = e.target.checked;
                        setDraft(
                          (d) =>
                            d && {
                              ...d,
                              allergies: flag
                                ? d.allergies.includes(a.id)
                                  ? d.allergies
                                  : [...d.allergies, a.id]
                                : d.allergies.filter((id) => id !== a.id),
                            },
                        );
                      }}
                      className="h-5 w-5 accent-brand"
                    />
                    {a.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                data-testid="save-edits"
                onClick={() => {
                  const next: UserEdits = { ...draft };
                  // Choosing the type that was found is no edit.
                  if (next.skin_type === analysis.skin_type) delete next.skin_type;
                  saveEdits(next);
                }}
                className="flex min-h-11 items-center justify-center rounded-full bg-brand px-6 text-sm font-medium text-brand-foreground hover:opacity-90"
              >
                Save changes
              </button>
              <button
                type="button"
                data-testid="cancel-edits"
                onClick={() => setDraft(null)}
                className="flex min-h-11 items-center justify-center rounded-full border border-sage/50 px-6 text-sm text-brand hover:bg-brand-soft"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="reset-edits"
                onClick={() => saveEdits({ removed_concerns: [], allergies: [] })}
                className="flex min-h-11 items-center justify-center px-4 text-sm text-muted underline"
              >
                Reset to the found result
              </button>
            </div>
          </section>
        )}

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
        {concerns.length > 0 && (
          <section className="space-y-3">
            <p className="text-xs font-medium text-muted uppercase tracking-wide">Concerns</p>
            {concerns.map((c) => (
              <div key={c.type} className="rounded-xl border border-surface-border bg-surface px-4 py-3 space-y-1 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium capitalize">{concernLabel(c.type)}</span>
                  <span className={`text-xs font-medium uppercase tracking-wide px-2 py-0.5 rounded-full ${SEVERITY_COLOUR[c.severity]}`}>
                    {c.severity}
                  </span>
                </div>
                {c.zones.length > 0 && (
                  <p className="text-xs text-muted">Zones: {zoneLabel(c.zones)}</p>
                )}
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
