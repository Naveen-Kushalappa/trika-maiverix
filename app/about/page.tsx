import type { Metadata } from 'next';
import ContentPage from '../_components/ContentPage';
import { PAGES } from '@/lib/pages';

export const metadata: Metadata = { title: 'About Us | DailyFace' };

export default function AboutPage() {
  return <ContentPage page={PAGES.about} testId="page-about" />;
}
