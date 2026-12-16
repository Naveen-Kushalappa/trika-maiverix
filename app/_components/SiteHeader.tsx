import Link from 'next/link';
import { APP_NAME, CONTAINER_CLASS, NAV_LINKS } from '@/lib/site';

const focus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-zinc-50';

export default function SiteHeader() {
  return (
    <header className="w-full border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-black">
      <div className={`${CONTAINER_CLASS} flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2`}>
        {/* Wrapper for the brand: a logo image can be added here later. */}
        <div className="flex items-center">
          <Link
            href="/"
            data-testid="header-brand"
            className={`text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 ${focus}`}
          >
            {APP_NAME}
          </Link>
        </div>
        <nav aria-label="Main">
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            {NAV_LINKS.map((link) => {
              return (
                <li key={link.testId}>
                  <Link
                    href={link.href}
                    data-testid={link.testId}
                    className={
                      link.button
                        ? `inline-flex items-center rounded-full bg-zinc-900 px-4 py-2 font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-300 ${focus}`
                        : `text-zinc-700 hover:text-zinc-900 hover:underline dark:text-zinc-300 dark:hover:text-zinc-50 ${focus}`
                    }
                  >
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
