import { cacheLife } from 'next/cache';
import { copyrightLine } from '@/lib/site';

// Cached so the current-year read is allowed during prerender (cacheComponents).
export default async function Copyright() {
  'use cache';
  cacheLife('days');
  return (
    <p data-testid="footer-copyright" className="text-zinc-600 dark:text-zinc-400">
      {copyrightLine(new Date().getFullYear())}
    </p>
  );
}
