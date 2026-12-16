'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import BudgetSelector from '@/app/_components/BudgetSelector';
import ProductCard from '@/app/_components/ProductCard';
import { CARD_CLASS, CARD_MAIN_CLASS } from '@/lib/site';
import { getRecommendations } from '@/lib/mockRecommend';
import type { RecommendAnalysis } from '@/lib/mockRecommend';
import {
  DEFAULT_BUDGET,
  EMPTY_STEP_NOTE,
  buildStepSections,
  needsDermatologistBanner,
} from '@/lib/recommendations';
import type { BudgetChoice, RecommendedProduct } from '@/lib/recommendations';

type Status = 'loading' | 'ready' | 'error';

export default function RecommendationsPage() {
  const [analysis, setAnalysis] = useState<RecommendAnalysis | null>(null);
  const [choice, setChoice] = useState<BudgetChoice>(DEFAULT_BUDGET);
  const [status, setStatus] = useState<Status>('loading');
  const [products, setProducts] = useState<RecommendedProduct[]>([]);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const raw = sessionStorage.getItem('df_analysis');
    // sessionStorage exists only in the browser, so it is read after mount, not during render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (raw) setAnalysis(JSON.parse(raw));
  }, []);

  useEffect(() => {
    if (!analysis) return;
    let current = true;
    // A new choice or a retry starts a new request; show the pending text until it answers.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus('loading');
    getRecommendations(analysis, choice)
      .then((response) => {
        if (!current) return;
        setProducts(response.products);
        setStatus('ready');
      })
      .catch(() => {
        if (current) setStatus('error');
      });
    return () => {
      current = false;
    };
  }, [analysis, choice, attempt]);

  if (!analysis) {
    return (
      <main className={CARD_MAIN_CLASS}>
        <p className="text-zinc-500 dark:text-zinc-400 text-sm" data-testid="no-analysis">
          No analysis found.{' '}
          <Link href="/consent" className="underline" data-testid="start-over-link">
            Start over
          </Link>
        </p>
      </main>
    );
  }

  return (
    <main className={CARD_MAIN_CLASS}>
      <div className={CARD_CLASS}>
        <h1 className="text-2xl font-semibold tracking-tight">Products for you</h1>

        {needsDermatologistBanner(analysis) && (
          <div
            data-testid="dermatologist-banner"
            className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 dark:bg-red-950 dark:border-red-800 dark:text-red-400"
          >
            Some signs may need a professional opinion. Please consider seeing a dermatologist.
          </div>
        )}

        <BudgetSelector value={choice} onChange={setChoice} />

        {status === 'loading' && (
          <p className="text-sm text-zinc-500 dark:text-zinc-400" role="status" data-testid="recommendations-loading">
            Finding products for you…
          </p>
        )}

        {status === 'error' && (
          <div className="space-y-3" data-testid="recommendations-error">
            <p className="text-sm text-red-700 dark:text-red-400" role="alert">
              We could not load products. Please try again.
            </p>
            <button
              type="button"
              data-testid="retry-button"
              onClick={() => setAttempt((n) => n + 1)}
              className="flex h-11 w-full items-center justify-center rounded-full bg-brand text-sm font-medium text-brand-foreground transition-opacity hover:opacity-90"
            >
              Try again
            </button>
          </div>
        )}

        {status === 'ready' &&
          buildStepSections(products).map((section) => (
            <section key={section.step} className="space-y-3" data-testid={`step-${section.step}`}>
              <h2 className="text-xs font-medium text-zinc-400 dark:text-zinc-500 uppercase tracking-wide">
                {section.label}
              </h2>
              {section.empty ? (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">{EMPTY_STEP_NOTE}</p>
              ) : (
                section.products.map((product) => (
                  <ProductCard key={product.id} product={product} choice={choice} />
                ))
              )}
            </section>
          ))}
      </div>
    </main>
  );
}
