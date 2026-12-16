import Image from "next/image";
import Link from "next/link";
import HowItWorks from "./_components/HowItWorks";
import {
  APP_DESCRIPTION,
  APP_NAME,
  PAGE_MAIN_CLASS,
} from "@/lib/site";

export default function Home() {
  return (
    <main className={`${PAGE_MAIN_CLASS} font-sans`}>
      <section className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between sm:gap-10">
        <div className="flex w-full flex-col items-start gap-4 sm:w-auto">
          <h1 className="text-2xl font-semibold leading-10 tracking-tight text-black dark:text-zinc-50 sm:text-3xl">
            Welcome to {APP_NAME}
          </h1>
          <p className="max-w-md text-lg leading-8 text-zinc-600 dark:text-zinc-400">
            {APP_DESCRIPTION} Share a photo and get a simple skin report in a few
            steps.
          </p>
          <Link
            href="/consent"
            data-testid="btn-get-started"
            className="flex h-12 items-center justify-center rounded-full bg-zinc-900 px-8 text-base font-medium text-white transition-colors hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-300 dark:focus-visible:outline-zinc-50"
          >
            Get started
          </Link>
        </div>
        {/* Placeholder drawing: replace the file or the src with the final image. */}
        <Image
          src="/face-placeholder.svg"
          alt=""
          width={400}
          height={400}
          loading="eager"
          data-testid="hero-face"
          className="h-auto w-56 shrink-0 rounded-3xl sm:w-64 lg:w-80"
        />
      </section>
      <HowItWorks />
    </main>
  );
}
