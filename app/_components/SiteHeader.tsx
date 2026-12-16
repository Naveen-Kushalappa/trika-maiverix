import Image from 'next/image';
import Link from 'next/link';
import { APP_NAME, CONTAINER_CLASS, NAV_LINKS } from '@/lib/site';

const focus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

export default function SiteHeader() {
  return (
    <header className="w-full border-b border-zinc-200 bg-background/80 backdrop-blur-sm dark:border-zinc-800 sticky top-0 z-10">
      <div className={`${CONTAINER_CLASS} flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2`}>
        <div className="flex items-center">
          <Link
            href="/"
            data-testid="header-brand"
            className={`flex items-center transition-opacity hover:opacity-80 ${focus}`}
          >
            <Image
              src="/logo-navbar.png"
              alt={APP_NAME}
              width={760}
              height={220}
              priority
              className="h-8 w-auto"
            />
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
                        ? `inline-flex items-center rounded-lg bg-brand px-4 py-2 font-semibold text-brand-foreground shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-md ${focus}`
                        : `relative text-foreground/70 transition-colors after:absolute after:left-0 after:-bottom-0.5 after:h-px after:w-0 after:bg-brand after:transition-all after:duration-200 hover:text-foreground hover:after:w-full ${focus}`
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
