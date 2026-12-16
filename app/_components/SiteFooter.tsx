import { Suspense } from 'react';
import Link from 'next/link';
import { CONTAINER_CLASS, DISCLAIMER, FOOTER_LINKS } from '@/lib/site';
import Copyright from './Copyright';

const focus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-50';

export default function SiteFooter() {
  return (
    <footer className="w-full border-t border-zinc-200 bg-white text-sm dark:border-zinc-800 dark:bg-black">
      <div className={`${CONTAINER_CLASS} flex flex-col items-center gap-3 py-6 text-center sm:gap-4 sm:py-8`}>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap justify-center gap-x-6 sm:gap-y-2">
            {FOOTER_LINKS.map((link) => (
              <li key={link.testId}>
                <Link
                  href={link.href}
                  data-testid={link.testId}
                  className={`inline-flex min-h-11 items-center sm:min-h-0 text-zinc-700 hover:text-zinc-900 hover:underline dark:text-zinc-300 dark:hover:text-zinc-50 ${focus}`}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p data-testid="footer-disclaimer" className="text-zinc-600 dark:text-zinc-400">
          {DISCLAIMER}
        </p>
        <Suspense fallback={null}>
          <Copyright />
        </Suspense>
      </div>
    </footer>
  );
}
