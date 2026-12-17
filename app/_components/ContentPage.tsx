import type { ReactNode } from 'react';
import Link from 'next/link';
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
function boldLeadLabel(text: string) {
  const match = text.match(/^([A-Z][^.:]{0,38}[.:])\s+([\s\S]*)$/);
  if (!match) return text;
  const [, label, rest] = match;
  return (
    <>
      <strong className="font-semibold text-foreground">{label}</strong> {rest}
    </>
  );
}

// Shows the first match of the link's words as a link; otherwise bolds a
// leading label when asked to; otherwise the text is unchanged.
function BodyText({
  text,
  link,
  boldLead,
}: {
  text: string;
  link: PageSection['link'];
  boldLead?: boolean;
}) {
  const start = link ? text.indexOf(link.text) : -1;
  if (link && start !== -1) {
    return (
      <>
        {text.slice(0, start)}
        <Link
          href={link.href}
          className="font-medium text-foreground underline hover:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"
        >
          {link.text}
        </Link>
        {text.slice(start + link.text.length)}
      </>
    );
  }
  return boldLead ? boldLeadLabel(text) : text;
}

const BODY_CLASS = 'break-words leading-7 text-foreground/80';

// A section's text: paragraphs, a bulleted or numbered list, or (highlight) a
// checkmark callout list.
function SectionBody({ section }: { section: PageSection }) {
  const { body, link, list, boldLead, highlight } = section;

  if (highlight) {
    return (
      <ul className="flex flex-col gap-2">
        {body.map((text) => (
          <li key={text} className="flex gap-2">
            <span aria-hidden className="mt-0.5 text-brand">
              ✓
            </span>
            <span className={BODY_CLASS}>
              <BodyText text={text} link={link} />
            </span>
          </li>
        ))}
      </ul>
    );
  }

  if (!list) {
    return body.map((text) => (
      <p key={text} className={BODY_CLASS}>
        <BodyText text={text} link={link} />
      </p>
    ));
  }

  const List = list === 'numbers' ? 'ol' : 'ul';
  return (
    <List
      className={`flex flex-col gap-2 pl-6 ${list === 'numbers' ? 'list-decimal' : 'list-disc'}`}
    >
      {body.map((text) => (
        <li key={text} className={BODY_CLASS}>
          <BodyText text={text} link={link} boldLead={boldLead} />
        </li>
      ))}
    </List>
  );
}

function Section({ section }: { section: PageSection }) {
  if (section.highlight) {
    return (
      <section className="flex max-w-3xl flex-col gap-3 rounded-2xl border border-surface-border bg-surface px-5 py-4 shadow-sm">
        <h2 className="text-xl font-semibold text-balance [word-spacing:0.12em] text-foreground">
          {section.heading}
        </h2>
        <SectionBody section={section} />
      </section>
    );
  }

  return (
    <section className="flex max-w-3xl flex-col gap-3 pt-2 sm:pt-4">
      <h2 className="text-xl font-semibold text-balance [word-spacing:0.12em] text-foreground">
        {section.heading}
      </h2>
      <SectionBody section={section} />
    </section>
  );
}

// Shared shell for the draft content pages: one h1, optional intro, then sections.
export default function ContentPage({ page, testId, children }: ContentPageProps) {
  return (
    <main data-testid={testId} className={`${PAGE_MAIN_CLASS} font-sans`}>
      <header className="flex max-w-3xl flex-col gap-2">
        <h1 className="text-2xl font-semibold [word-spacing:0.12em] text-foreground sm:text-3xl">
          {page.title}
        </h1>
        {page.intro && <p className="text-lg leading-8 text-muted">{page.intro}</p>}
      </header>
      {page.sections.map((section) => (
        <Section key={section.heading} section={section} />
      ))}
      {children}
    </main>
  );
}
