import Image from "next/image";
import Link from "next/link";
import HowItWorks from "./_components/HowItWorks";
import {
  APP_DESCRIPTION,
  PAGE_MAIN_CLASS,
} from "@/lib/site";

export default function Home() {
  return (
    <main className={`${PAGE_MAIN_CLASS} font-sans`}>
      <section className="flex flex-col items-center gap-10 py-4 sm:flex-row sm:justify-between sm:gap-10 sm:py-10">
        <div className="flex w-full flex-col items-start gap-5 sm:w-auto">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight sm:text-5xl sm:leading-tight">
            Know your <span className="text-brand">skin</span>,<br />
            shop with confidence
          </h1>
          <p className="max-w-md text-lg leading-8 text-foreground/70">
            {APP_DESCRIPTION} Share a photo and get a simple skin report in a few
            steps.
          </p>
          <Link
            href="/consent"
            data-testid="btn-get-started"
            className="flex h-12 items-center justify-center rounded-full bg-brand px-8 text-base font-medium text-brand-foreground shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Get started
          </Link>
          <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-foreground/60">
            <li className="flex items-center gap-1.5">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-brand" />
              No photos stored
            </li>
            <li className="flex items-center gap-1.5">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-brand" />
              Free to use
            </li>
            <li className="flex items-center gap-1.5">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-brand" />
              Takes about a minute
            </li>
          </ul>
        </div>
        <div className="relative w-56 shrink-0 sm:w-64 lg:w-80">
          <div
            aria-hidden
            className="absolute inset-0 -z-10 scale-110 rounded-[40%_60%_55%_45%/50%_45%_55%_50%] bg-brand-soft"
          />
          {/* Placeholder drawing: replace the file or the src with the final image. */}
          <Image
            src="/face-placeholder.svg"
            alt=""
            width={400}
            height={400}
            loading="eager"
            data-testid="hero-face"
            className="h-auto w-full rounded-3xl shadow-lg"
          />
        </div>
      </section>
      <HowItWorks />
    </main>
  );
}
