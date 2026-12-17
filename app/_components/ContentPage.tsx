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

// Shows the first match of the link's words as a link; other text is unchanged.
function BodyText({ text, link }: { text: string; link: PageSection['link'] }) {
  const start = link ? text.indexOf(link.text) : -1;
  if (!link || start === -1) return text;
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

const BODY_CLASS = 'break-words leading-7 text-foreground/80';

// A section's text: paragraphs, or a bulleted or numbered list.
function SectionBody({ section }: { section: PageSection }) {
  const { body, link, list } = section;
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
          <BodyText text={text} link={link} />
        </li>
      ))}
    </List>
  );
}

function Section({ section }: { section: PageSection }) {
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
