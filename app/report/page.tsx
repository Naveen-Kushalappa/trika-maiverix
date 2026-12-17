'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CARD_CLASS, CARD_MAIN_CLASS } from '@/lib/site';
import { buildSkinRows, readReportSource, reportConcerns } from '@/lib/reportRows';
import { clearBrowserAnalysis } from '@/lib/startOver';
import { SKIN_TYPES, type SkinType } from '@/lib/catalogue';
import { needsDermatologistBanner } from '@/lib/recommendations';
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

// First letter up, the rest as it is ("light-dark" becomes "Light-dark").
function upperFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Each part of the face with a capital on every word: "Left Cheek, Under Eyes".
function zoneTitleLabel(zones: string[]): string {
  return zones
    .map((z) => (z === 't_zone' ? 'T-Zone' : z.split('_').map(upperFirst).join(' ')))
    .join(', ');
}

function zoneLabel(zones: string[]): string {
  if (zones.length === 0) return '';
  return zones.map((z) => (z === 't_zone' ? 'T-zone' : z.replace(/_/g, ' '))).join(', ');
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
  // The user's chosen skin type wins over the found one, whichever result is the headline.
  const skinTypeEdited = analysis !== null && edits.skin_type !== undefined;
  const shownSkinType = skinTypeEdited ? edits.skin_type : headline?.skin_type;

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
          <p className="text-xs text-muted mt-1">Confidence: <span className="capitalize">{headline?.confidence}</span></p>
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

        {/* Referral banner: any severe concern or the referral flag (US-5 AC4). It reads the analysis
            as found, never the user's edited copy, so removing a concern cannot hide it. */}
        {analysis && needsDermatologistBanner(analysis) && (
          <div className="rounded-xl bg-accent-soft border border-accent/40 px-4 py-3 text-sm text-accent">
            Some signs may need a professional opinion. Please consider seeing a dermatologist.
          </div>
        )}

        {/* Skin type */}
        <section className="rounded-xl border border-surface-border bg-surface px-5 py-4 space-y-1 shadow-sm">
          <p className="text-xs font-medium text-muted uppercase tracking-wide">Skin type</p>
          <p className="text-xl font-semibold capitalize" data-testid="skin-type">
            {shownSkinType}
            {skinTypeEdited && (
              <span className="ml-2 text-xs font-normal normal-case text-muted">(edited by you)</span>
            )}
          </p>
          {analysis && (
            <p className="text-xs text-muted">
              Skin type analysis from one photo can be inaccurate, you can edit this value in the section below
            </p>
          )}
        </section>

        {/* Your details and allergies: its own card, only with an AI result (products are matched from it). */}
        {analysis && draft === null && (
          <section
            className="space-y-4 rounded-xl border border-surface-border bg-surface px-5 py-4 shadow-sm"
            data-testid="your-details"
          >
            <div className="space-y-1">
              <p className="text-lg font-semibold tracking-tight text-foreground">Your details and allergies</p>
              <p className="text-xs leading-relaxed text-muted">
                Skin type not right, or allergic to something? Change it here before we pick your products.
              </p>
            </div>

            {edits.allergies.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-foreground">Allergies</p>
                <div className="flex flex-wrap gap-2" data-testid="allergy-pills">
                  {edits.allergies.map((id) => (
                    <span key={id} className="rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
                      No {ALLERGENS.find((a) => a.id === id)?.label}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {edits.removed_concerns.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-foreground">Concerns you removed</p>
                <div className="flex flex-wrap gap-2" data-testid="removed-pills">
                  {edits.removed_concerns.map((c) => (
                    <span key={c} className="rounded-full border border-sage/50 px-3 py-1 text-xs capitalize text-muted">
                      {c.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>
            )}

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
              className="flex min-h-11 w-full items-center justify-center rounded-full border border-sage/50 px-4 text-sm font-medium text-brand transition-colors hover:bg-brand-soft"
            >
              Edit details and allergies
            </button>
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
              <p className="text-xs text-muted">Found from your photo: {upperFirst(analysis.skin_type)}.</p>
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
                      className="h-5 w-5 shrink-0 accent-brand"
                    />
                    {type.replace(/_/g, ' ')}
                  </label>
                ))}
              </fieldset>
            )}

            <fieldset className="space-y-2">
              <legend className="text-xs font-medium text-muted uppercase tracking-wide">
                Your allergies (if any)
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
                      className="h-5 w-5 shrink-0 accent-brand"
                    />
                    {a.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-col gap-3 border-t border-surface-border pt-5">
              <button
                type="button"
                data-testid="save-edits"
                onClick={() => {
                  const next: UserEdits = { ...draft };
                  // Choosing the type that was found is no edit.
                  if (next.skin_type === analysis.skin_type) delete next.skin_type;
                  saveEdits(next);
                }}
                className="flex min-h-12 w-full items-center justify-center rounded-full bg-brand px-6 text-sm font-semibold text-brand-foreground shadow-sm transition-opacity hover:opacity-90"
              >
                Save changes
              </button>
              <button
                type="button"
                data-testid="cancel-edits"
                onClick={() => setDraft(null)}
                className="flex min-h-12 w-full items-center justify-center rounded-full border border-sage/50 px-6 text-sm font-medium text-brand transition-colors hover:bg-brand-soft"
              >
                Cancel
              </button>
              <button
                type="button"
                data-testid="reset-edits"
                onClick={() => saveEdits({ removed_concerns: [], allergies: [] })}
                className="mx-auto flex min-h-11 items-center justify-center px-4 text-sm text-muted underline underline-offset-4 hover:text-foreground"
              >
                Reset to the found result
              </button>
            </div>
          </section>
        )}

        {/* Skin analysis rows: the AI result first; the browser-side analysis fills what the AI
            cannot say (skin colour, swellness) and is the whole source when there is no AI result. */}
        <section className="space-y-3" data-testid="skin-analysis">
          <p className="text-xs font-medium text-muted uppercase tracking-wide">Skin analysis</p>

          <div className="divide-y divide-surface-border rounded-xl border border-surface-border bg-surface px-5 shadow-sm">
            {skinRows.skinColor && (
              <div className="flex items-center justify-between gap-3 py-3">
                <p className="text-sm font-medium text-foreground">Skin color</p>
                <p className="text-sm font-semibold" data-testid="skin-color">
                  {upperFirst(skinRows.skinColor)}
                </p>
              </div>
            )}

            {skinRows.rows.map((row) =>
              row.state.kind === 'unknown' ? null : (
                <div key={row.key} className="flex items-center justify-between gap-6 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">{row.label}</p>
                    {row.state.kind === 'found' && row.state.zones.length > 0 && (
                      <p className="mt-1 text-xs leading-relaxed text-muted">
                        {upperFirst(zoneLabel(row.state.zones))}
                      </p>
                    )}
                  </div>
                  {row.state.kind === 'found' ? (
                    <span
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase ${SEVERITY_COLOUR[row.state.severity]}`}
                    >
                      {row.state.severity}
                    </span>
                  ) : (
                    <p className="shrink-0 text-xs text-muted">None detected</p>
                  )}
                </div>
              ),
            )}
          </div>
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
              <div
                key={c.type}
                className="flex items-center justify-between gap-6 rounded-xl border border-surface-border bg-surface px-4 py-3 shadow-sm"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium capitalize">{concernLabel(c.type)}</p>
                  {c.zones.length > 0 && (
                    <p className="mt-1 text-xs leading-relaxed text-muted">{zoneTitleLabel(c.zones)}</p>
                  )}
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase ${SEVERITY_COLOUR[c.severity]}`}
                >
                  {c.severity}
                </span>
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
          Daily Face only gives cosmetic guidance, not medical diagnosis.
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

        {/* Retake: clear this analysis (results, edits, consent, photo) before the next photo. */}
        <Link
          href="/consent"
          data-testid="analyse-again-link"
          onClick={clearBrowserAnalysis}
          className="flex h-11 w-full items-center justify-center rounded-lg border border-sage/50 bg-surface text-sm text-brand hover:bg-brand-soft transition-colors"
        >
          Analyse a different photo
        </Link>
      </div>
    </main>
  );
}
