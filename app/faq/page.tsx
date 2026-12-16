import type { Metadata } from 'next';
import ContentPage from '../_components/ContentPage';
import { PAGES } from '@/lib/pages';

export const metadata: Metadata = { title: 'FAQ | DailyFace' };

export default function FaqPage() {
  return <ContentPage page={PAGES.faq} testId="page-faq" />;
}
