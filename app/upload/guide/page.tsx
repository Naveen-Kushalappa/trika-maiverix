import Link from 'next/link';
import ConsentGuard from '@/app/_components/ConsentGuard';
import { CARD_CLASS, CARD_MAIN_CLASS } from '@/lib/site';

const TIPS = [
  'Face a window or bright light — no overhead lighting',
  'Remove glasses, hats, and move hair off your face',
  'No makeup, no filters',
  'Centre your face and look straight at the camera',
  'Hold still — avoid motion blur',
];

export default function GuidePage() {
  return (
    <ConsentGuard>
    <main className={CARD_MAIN_CLASS}>
      <div className={CARD_CLASS}>
        <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200">
          ← Back
        </Link>

        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Get your photo ready</h1>
          <p className="mt-2 text-zinc-500 dark:text-zinc-400">A clear photo gives you a better analysis.</p>
        </div>

        <ul className="space-y-4">
          {TIPS.map((tip) => (
            <li key={tip} className="flex items-start gap-3">
              <span className="mt-0.5 h-5 w-5 shrink-0 rounded-full bg-[image:var(--brand-gradient)] text-brand-foreground text-[10px] font-bold flex items-center justify-center">
                ✓
              </span>
              <span className="text-sm text-zinc-700 dark:text-zinc-300">{tip}</span>
            </li>
          ))}
        </ul>

        <Link
          href="/upload"
          className="flex h-12 w-full items-center justify-center rounded-full bg-[image:var(--brand-gradient)] text-brand-foreground text-sm font-medium shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-md"
        >
          I&apos;m ready
        </Link>

        <p className="text-xs text-zinc-400 dark:text-zinc-500 text-center">
          How your photo is used is explained on the{' '}
          <Link href="/consent" className="underline hover:text-zinc-600 dark:hover:text-zinc-300">
            consent page
          </Link>
          .
        </p>
      </div>
    </main>
    </ConsentGuard>
  );
}
