'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import BudgetSelector from '@/app/_components/BudgetSelector';
import ProductCard from '@/app/_components/ProductCard';
import { CARD_MAIN_CLASS } from '@/lib/site';
import { RecommendError, getRecommendations } from '@/lib/recommendClient';
import {
  DEFAULT_BUDGET,
  EMPTY_STEP_NOTE,
  buildStepSections,
  needsDermatologistBanner,
} from '@/lib/recommendations';
import { EDITS_KEY, applyEdits, readEdits, type UserEdits } from '@/lib/userEdits';
import { buildRoutine } from '@/lib/routine';
import type { BudgetChoice, RecommendAnalysis, RecommendedProduct } from '@/lib/recommendations';

// 'invalid_analysis' means the saved analysis was refused: trying again cannot help (FR8.2).
type Status = 'loading' | 'ready' | 'error' | 'invalid_analysis';

export default function RecommendationsPage() {
  const [analysis, setAnalysis] = useState<RecommendAnalysis | null>(null);
  const [choice, setChoice] = useState<BudgetChoice>(DEFAULT_BUDGET);
  const [status, setStatus] = useState<Status>('loading');
  const [products, setProducts] = useState<RecommendedProduct[]>([]);
  const [attempt, setAttempt] = useState(0);
  // What the user changed on the report page: skin type, wrong concerns, allergies.
  const [edits, setEdits] = useState<UserEdits>({ removed_concerns: [], allergies: [] });

  useEffect(() => {
    const raw = sessionStorage.getItem('df_analysis');
    // sessionStorage exists only in the browser, so it is read after mount, not during render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (raw) setAnalysis(JSON.parse(raw));
    // Set in the same pass as the analysis, so the first request already carries the edits.
    setEdits(readEdits(sessionStorage.getItem(EDITS_KEY)));
  }, []);

  useEffect(() => {
    if (!analysis) return;
    let current = true;
    // A new choice or a retry starts a new request; show the pending text until it answers.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus('loading');
    getRecommendations(applyEdits(analysis, edits), choice, undefined, edits.allergies)
      .then((response) => {
        if (!current) return;
        setProducts(response.products);
        setStatus('ready');
      })
      .catch((error: unknown) => {
        if (!current) return;
        const refused = error instanceof RecommendError && error.code === 'invalid_analysis';
        setStatus(refused ? 'invalid_analysis' : 'error');
      });
    return () => {
      current = false;
    };
  }, [analysis, edits, choice, attempt]);

  if (!analysis) {
    return (
      <main className={CARD_MAIN_CLASS}>
        <p className="text-sm text-muted" data-testid="no-analysis">
          No analysis found.{' '}
          <Link href="/consent" className="text-brand underline" data-testid="start-over-link">
            Start over
          </Link>
        </p>
      </main>
    );
  }

  return (
    <main className={CARD_MAIN_CLASS}>
      <div className="flex flex-col gap-5 sm:gap-7">
        <div>
          <Link
            href="/report"
            data-testid="back-to-report-link"
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-brand hover:underline"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4 stroke-brand"
            >
              <path d="M20 12H4M11 5l-7 7 7 7" />
            </svg>
            Back to your report
          </Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Products for you</h1>
          <p className="mt-2 text-sm leading-6 text-muted sm:text-base">
            A simple routine in four steps, with the price and key ingredients of each product.
          </p>
        </div>

        {needsDermatologistBanner(analysis) && (
          <div
            data-testid="dermatologist-banner"
            className="flex items-start gap-3 rounded-2xl border border-accent/40 bg-accent-soft px-4 py-3 text-sm leading-6 text-foreground"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mt-0.5 h-5 w-5 shrink-0 stroke-accent"
            >
              <path d="M12 4l9 16H3l9-16zM12 10v4M12 17v.01" />
            </svg>
            <p>Some signs may need a professional opinion. Please consider seeing a dermatologist.</p>
          </div>
        )}

        <BudgetSelector value={choice} onChange={setChoice} />

        {status === 'loading' && (
          <p className="text-sm text-muted" role="status" data-testid="recommendations-loading">
            Finding products for you…
          </p>
        )}

        {status === 'error' && (
          <div
            className="space-y-3 rounded-2xl border border-accent/40 bg-accent-soft p-4"
            data-testid="recommendations-error"
          >
            <p className="text-sm text-foreground" role="alert">
              We could not load products. Please try again.
            </p>
            <button
              type="button"
              data-testid="retry-button"
              onClick={() => setAttempt((n) => n + 1)}
              className="flex h-11 w-full items-center justify-center rounded-full bg-brand px-6 text-sm font-medium text-brand-foreground transition-opacity hover:opacity-90 sm:w-auto"
            >
              Try again
            </button>
          </div>
        )}

        {status === 'invalid_analysis' && (
          <div
            className="space-y-3 rounded-2xl border border-accent/40 bg-accent-soft p-4"
            data-testid="recommendations-invalid-analysis"
          >
            <p className="text-sm text-foreground" role="alert">
              We could not use this skin analysis. Please retake your photo to get products.
            </p>
            <Link
              href="/upload"
              data-testid="retake-photo-link"
              className="flex h-11 w-full items-center justify-center rounded-full bg-brand px-6 text-sm font-medium text-brand-foreground transition-opacity hover:opacity-90 sm:w-auto"
            >
              Retake photo
            </Link>
          </div>
        )}

        {status === 'ready' && (
          <ol className="flex flex-col gap-7 sm:gap-10">
            {buildStepSections(products).map((section) => (
              // From `sm:` the badge sits in a left gutter, joined to the next step by a thin line.
              <li
                key={section.step}
                data-testid={`step-${section.step}`}
                className="group relative flex flex-col gap-3 sm:pl-14"
              >
                <span
                  aria-hidden="true"
                  className="absolute top-12 -bottom-8 left-5 hidden w-px bg-sage/50 sm:block sm:group-last:hidden"
                />
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-brand-foreground sm:absolute sm:top-0 sm:left-0 sm:h-10 sm:w-10 sm:text-base">
                    {section.number}
                  </span>
                  <h2 className="text-lg font-semibold tracking-tight sm:text-xl sm:leading-10">{section.label}</h2>
                </div>
                {section.empty ? (
                  <p className="rounded-2xl border border-dashed border-sage/70 px-4 py-5 text-sm text-muted">
                    {EMPTY_STEP_NOTE}
                  </p>
                ) : (
                  section.products.map((product) => (
                    <ProductCard key={product.id} product={product} choice={choice} />
                  ))
                )}
              </li>
            ))}
          </ol>
        )}

        {status === 'ready' && products.length > 0 && <RoutineSection products={products} />}
      </div>
    </main>
  );
}

/** US-7: morning and night steps from the products shown above. */
function RoutineSection({ products }: { products: RecommendedProduct[] }) {
  const routine = buildRoutine(products);
  const halves = [
    { key: 'am', title: 'Morning', steps: routine.am },
    { key: 'pm', title: 'Night', steps: routine.pm },
  ] as const;
  return (
    <section className="flex flex-col gap-5" data-testid="routine">
      <div>
        <h2 className="text-lg font-semibold tracking-tight sm:text-xl">Your morning and night routine</h2>
        <p className="mt-1 text-sm text-muted">The same products as above, in the order to use them.</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        {halves.map((half) => (
          <div
            key={half.key}
            data-testid={`routine-${half.key}`}
            className="rounded-2xl border border-surface-border bg-surface p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-baseline justify-between gap-3 border-b border-surface-border pb-4">
              <h3 className="text-sm font-semibold uppercase tracking-wide text-brand">{half.title}</h3>
              <p className="text-xs text-muted">
                {half.steps.length} {half.steps.length === 1 ? 'step' : 'steps'}
              </p>
            </div>
            <ol className="mt-5 flex flex-col gap-5">
              {half.steps.map((step, i) => (
                <li key={`${step.productId}-${half.key}`} className="flex gap-4">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium tracking-wide text-muted uppercase">{step.brand}</p>
                    <p className="mt-0.5 text-sm leading-snug font-semibold break-words text-foreground">
                      {step.name}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-muted">{step.how}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      <div className="rounded-2xl bg-brand-soft/50 px-5 py-4">
        <p className="text-xs font-semibold tracking-wide text-brand uppercase">Good to know</p>
        <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted">
          {routine.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
