import type { Metadata } from 'next';
import ContentPage from '../_components/ContentPage';
import { PAGES } from '@/lib/pages';

export const metadata: Metadata = { title: 'Terms & Conditions | DailyFace' };

export default function TermsPage() {
  return <ContentPage page={PAGES.terms} testId="page-terms" />;
}
