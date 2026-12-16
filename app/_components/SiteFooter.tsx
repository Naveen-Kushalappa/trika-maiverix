import { Suspense } from 'react';
import Link from 'next/link';
import { CONTAINER_CLASS, DISCLAIMER, FOOTER_LINKS } from '@/lib/site';
import Copyright from './Copyright';

const focus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

export default function SiteFooter() {
  return (
    <footer className="w-full border-t border-zinc-200 bg-background text-sm dark:border-zinc-800">
      <div className={`${CONTAINER_CLASS} flex flex-col items-center gap-3 py-6 text-center sm:gap-4 sm:py-8`}>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap justify-center gap-x-6 sm:gap-y-2">
            {FOOTER_LINKS.map((link) => (
              <li key={link.testId}>
                <Link
                  href={link.href}
                  data-testid={link.testId}
                  className={`inline-flex min-h-11 items-center text-foreground/70 transition-colors sm:min-h-0 hover:text-brand hover:underline ${focus}`}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p data-testid="footer-disclaimer" className="text-foreground/60">
          {DISCLAIMER}
        </p>
        <Suspense fallback={null}>
          <Copyright />
        </Suspense>
      </div>
    </footer>
  );
}
