import type { Metadata } from 'next';
import Link from 'next/link';
import ContentPage from '../_components/ContentPage';
import { PAGES } from '@/lib/pages';

export const metadata: Metadata = { title: 'Privacy | DailyFace' };

export default function PrivacyPage() {
  return (
    <ContentPage page={PAGES.privacy} testId="page-privacy">
      <p className="leading-7 text-zinc-700 dark:text-zinc-300">
        You can read and agree to these points before you share a photo on the{' '}
        <Link
          href="/consent"
          data-testid="privacy-consent-link"
          className="font-medium text-zinc-900 underline hover:text-zinc-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:text-zinc-50 dark:hover:text-zinc-300 dark:focus-visible:outline-zinc-50"
        >
          consent page
        </Link>
        .
      </p>
    </ContentPage>
  );
}
