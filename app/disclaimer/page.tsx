import type { Metadata } from 'next';
import ContentPage from '../_components/ContentPage';
import { PAGES } from '@/lib/pages';

export const metadata: Metadata = { title: 'Disclaimer | DailyFace' };

export default function DisclaimerPage() {
  return <ContentPage page={PAGES.disclaimer} testId="page-disclaimer" />;
}
