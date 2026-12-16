import type { ReactNode } from 'react';
import type { PageContent } from '@/lib/pages';
import { PAGE_MAIN_CLASS } from '@/lib/site';

interface ContentPageProps {
  page: PageContent;
  testId: string;
  /** Optional extra content shown after the sections. */
  children?: ReactNode;
}

// Shared shell for the draft content pages: one h1, intro, then sections.
export default function ContentPage({ page, testId, children }: ContentPageProps) {
  return (
    <main data-testid={testId} className={`${PAGE_MAIN_CLASS} font-sans`}>
      <header className="flex max-w-3xl flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50 sm:text-3xl">
          {page.title}
        </h1>
        <p className="text-lg leading-8 text-zinc-600 dark:text-zinc-400">{page.intro}</p>
      </header>
      {page.sections.map((section) => (
        <section key={section.heading} className="flex max-w-3xl flex-col gap-2">
          <h2 className="text-xl font-semibold tracking-tight text-black dark:text-zinc-50">
            {section.heading}
          </h2>
          {section.body.map((text) => (
            <p key={text} className="break-words leading-7 text-zinc-700 dark:text-zinc-300">
              {text}
            </p>
          ))}
        </section>
      ))}
      {children}
    </main>
  );
}
