import type { ReactNode } from 'react';
import type { PageContent, PageSection } from '@/lib/pages';
import { PAGE_MAIN_CLASS } from '@/lib/site';

interface ContentPageProps {
  page: PageContent;
  testId: string;
  /** Optional extra content shown after the sections. */
  children?: ReactNode;
}

// A short leading label such as "Your face photo." or "Hosting:" at the start
// of a list item is bolded for scannability; the stored text itself never
// changes, only how this one word-for-word string is split and rendered.
function renderListItem(text: string) {
  const match = text.match(/^([A-Z][^.:]{0,38}[.:])\s+(.*)$/s);
  if (!match) return text;
  const [, label, rest] = match;
  return (
    <>
      <strong className="font-semibold text-foreground">{label}</strong> {rest}
    </>
  );
}

function Section({ section }: { section: PageSection }) {
  if (section.highlight) {
    return (
      <section className="flex max-w-3xl flex-col gap-3 rounded-2xl border border-surface-border bg-surface px-5 py-4 shadow-sm">
        <h2 className="text-xl font-semibold tracking-tight text-foreground">{section.heading}</h2>
        <ul className="flex flex-col gap-2">
          {section.body.map((text) => (
            <li key={text} className="flex gap-2">
              <span aria-hidden className="mt-0.5 text-brand">✓</span>
              <span className="break-words leading-7 text-foreground/80">{text}</span>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  return (
    <section className="flex max-w-3xl flex-col gap-2">
      <h2 className="text-xl font-semibold tracking-tight text-foreground">{section.heading}</h2>
      {section.list ? (
        <ul className="flex flex-col gap-2 list-disc pl-5 marker:text-brand">
          {section.body.map((text) => (
            <li key={text} className="break-words leading-7 text-foreground/80">
              {renderListItem(text)}
            </li>
          ))}
        </ul>
      ) : (
        section.body.map((text) => (
          <p key={text} className="break-words leading-7 text-foreground/80">
            {text}
          </p>
        ))
      )}
    </section>
  );
}

// Shared shell for the draft content pages: one h1, intro, then sections.
export default function ContentPage({ page, testId, children }: ContentPageProps) {
  return (
    <main data-testid={testId} className={`${PAGE_MAIN_CLASS} font-sans`}>
      <header className="flex max-w-3xl flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {page.title}
        </h1>
        <p className="text-lg leading-8 text-muted">{page.intro}</p>
      </header>
      {page.sections.map((section) => (
        <Section key={section.heading} section={section} />
      ))}
      {children}
    </main>
  );
}
