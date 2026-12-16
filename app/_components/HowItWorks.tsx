import { HOW_IT_WORKS_STEPS } from '@/lib/site';
import StepIcon from './StepIcon';

// Step cards with a number badge on the top edge and an arrow to the next step.
// Below `lg` the cards stack and the arrows point down; from `lg` they fill the
// shared page width in one row, so their edges line up with the header and footer.
export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="flex scroll-mt-4 flex-col gap-10 py-4 sm:gap-12"
    >
      <h2 className="text-center text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
        How it works
      </h2>
      <ol className="grid w-full grid-cols-1 gap-y-18 lg:grid-cols-4 lg:gap-x-10">
        {HOW_IT_WORKS_STEPS.map((step, index) => (
          <li
            key={step.title}
            data-testid={`how-step-${index + 1}`}
            className="relative flex flex-col items-center gap-2 rounded-3xl bg-brand-soft px-4 pt-8 pb-6 text-center transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-background shadow-sm sm:h-16 sm:w-16">
              <StepIcon number={index + 1} />
            </div>
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">{step.title}</h3>
            <p className="text-sm leading-6 text-zinc-700 dark:text-zinc-300">{step.text}</p>
            {index < HOW_IT_WORKS_STEPS.length - 1 && (
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable="false"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="absolute top-full left-1/2 mt-2 h-7 w-7 -translate-x-1/2 rotate-90 stroke-brand lg:top-1/2 lg:left-full lg:mt-0 lg:ml-1.5 lg:translate-x-0 lg:-translate-y-1/2 lg:rotate-0"
              >
                <path d="M2 12h20M15 5l7 7-7 7" />
              </svg>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
