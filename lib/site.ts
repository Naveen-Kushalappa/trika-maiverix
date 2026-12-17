// Shared wording and links for the DailyFace header, footer and homepage.
// Plain module: no React or Next imports, so node:test can load it.

export const APP_NAME = 'DailyFace';
export const APP_DESCRIPTION =
  'DailyFace looks at a face photo and gives cosmetic skin guidance.';
export const COPYRIGHT_OWNER = 'DailyFace by Trika Technologies';
export const DISCLAIMER = 'Daily Face only gives cosmetic guidance, not medical diagnosis.';

// Shared layout classes. Written as whole literal strings so Tailwind can see
// every class name. Small-screen values first, wider-screen values after `sm:`.
export const CONTAINER_CLASS = 'mx-auto w-full max-w-5xl px-4';
export const PAGE_MAIN_CLASS =
  'mx-auto w-full max-w-5xl px-4 flex flex-col gap-4 py-4 sm:gap-6 sm:py-6';
export const CARD_MAIN_CLASS = 'mx-auto w-full max-w-7xl px-4 py-4 sm:py-6';
export const CARD_CLASS =
  'mx-auto w-full max-w-lg space-y-4 rounded-3xl border border-black/5 bg-background p-6 shadow-sm dark:border-white/10 sm:max-w-lg sm:p-8';

export interface SiteLink {
  label: string;
  href: string;
  testId: string;
  /** Show the link with the filled button look. */
  button?: boolean;
}

export const NAV_LINKS: readonly SiteLink[] = [
  { label: 'About Us', href: '/about', testId: 'nav-about' },
  { label: 'Privacy', href: '/privacy', testId: 'nav-privacy' },
  { label: 'Get started', href: '/consent', testId: 'nav-get-started', button: true },
];

export const FOOTER_LINKS: readonly SiteLink[] = [
  { label: 'FAQ', href: '/faq', testId: 'footer-faq' },
  { label: 'Privacy', href: '/privacy', testId: 'footer-privacy' },
  { label: 'About Us', href: '/about', testId: 'footer-about' },
  { label: 'Terms & Conditions', href: '/terms', testId: 'footer-terms' },
  { label: 'Disclaimer', href: '/disclaimer', testId: 'footer-disclaimer-link' },
  { label: 'Get Started', href: '/consent', testId: 'footer-get-started' },
];

export interface HowItWorksStep {
  title: string;
  text: string;
}

export const HOW_IT_WORKS_STEPS: readonly HowItWorksStep[] = [
  {
    title: 'Agree to photo use',
    text: 'See how your photo is used, then tick to agree. Your photo is not stored.',
  },
  {
    title: 'Follow the guide',
    text: 'Short tips on light and framing help you get a clear photo.',
  },
  {
    title: 'Add your photo',
    text: 'Upload a photo from your device, or take one with your camera.',
  },
  {
    title: 'Read your report',
    text: 'See your skin type and any concerns, explained in plain language.',
  },
];

export function copyrightLine(year: number): string {
  return `© ${year} ${COPYRIGHT_OWNER}. All rights reserved.`;
}
