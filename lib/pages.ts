// Draft text for the FAQ, About Us, Terms, Disclaimer and Privacy pages.
// Plain data (no React) so node:test can check it. All text is a draft for the
// team to review; none of it is legal advice.

import { CONSENT_NOTICE } from './consent.ts';
import { DISCLAIMER } from './site.ts';

export interface PageSection {
  heading: string;
  body: string[];
  /** Show `body` as a list instead of paragraphs. */
  list?: 'bullets' | 'numbers';
  /** Words in `body` to show as a link, and the page they open. */
  link?: { text: string; href: string };
}

export interface PageContent {
  title: string;
  intro?: string;
  sections: PageSection[];
}

export type PageKey = 'faq' | 'about' | 'terms' | 'disclaimer' | 'privacy';

export const PAGES: Record<PageKey, PageContent> = {
  faq: {
    title: 'FAQ',
    intro: 'Short answers to common questions about DailyFace.',
    sections: [
      {
        heading: 'What does DailyFace do?',
        body: [
          'DailyFace looks at a face photo and gives cosmetic skin guidance in a simple report.',
        ],
      },
      {
        heading: 'Is my photo stored?',
        body: [
          'No. Your photo is used for one analysis and then discarded.',
          'It is never shared publicly or with other users, and never used to train AI models.',
        ],
      },
      {
        heading: 'Is the result medical advice?',
        body: [
          'No. The result is cosmetic guidance, not medical advice and not a diagnosis. For a skin concern, please see a doctor or dermatologist.',
        ],
      },
      {
        heading: 'How accurate is the result?',
        body: [
          'AI-generated results may not always be 100% accurate. Treat the report as a guide, not as a final answer.',
        ],
      },
      {
        heading: 'Why am I asked for consent for each photo?',
        body: [
          'Each photo is a new use of your image, so we ask you to agree again every time. You stay in control of every photo you share.',
        ],
      },
    ],
  },
  about: {
    title: 'About Us',
    sections: [
      {
        heading: 'Know your skin before you buy for it',
        body: [
          'DailyFace helps you understand your skin in about a minute. Upload a clear photo of your face, and we give you a plain-language read on your skin type and any visible concerns. You can then choose skincare products with more confidence and less guesswork.',
          'DailyFace is built by Trika Technologies.',
        ],
      },
      {
        heading: 'Why we built DailyFace',
        body: [
          'Most people pick skincare by trial and error. They buy a product, wait weeks, and often find it was wrong for their skin. Professional skin consultations help, but they are not always easy to reach or afford. We wanted to give everyone a quick, free first step.',
        ],
      },
      {
        heading: 'What we believe',
        list: 'bullets',
        body: [
          'Privacy first. Your photo is used for one analysis and then discarded. We do not store it, share it publicly or with other users, or use it to train AI models.',
          'Honest guidance. DailyFace gives cosmetic guidance, not a medical diagnosis. We say this clearly, every time.',
          'Plain language. Your report should make sense without a dictionary.',
          'Free to use. No payment and no sign-up needed to get your result.',
        ],
        link: { text: 'Privacy first', href: '/privacy' },
      },
      {
        heading: 'How it works',
        list: 'numbers',
        body: [
          'Read how your photo is used and agree.',
          'Follow a few quick tips on lighting and framing.',
          'Take a photo or upload one from your device.',
          'Read your skin report.',
        ],
      },
      {
        heading: 'Contact us',
        body: [
          'Questions, feedback or partnership ideas? Write to us at support@dailyface.com.'
        ],
        link: { text: 'support@dailyface.com', href: 'mailto:support@dailyface.com' },
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    intro:
      'Draft terms for DailyFace. This text is a draft pending legal review and is not yet final.',
    sections: [
      {
        heading: 'Use of the service',
        body: [
          'You may use DailyFace to get cosmetic skin guidance from a photo of your own face. You are responsible for having the right to share any photo you upload.',
        ],
      },
      {
        heading: 'Cosmetic guidance only',
        body: [
          'DailyFace gives cosmetic guidance. It is not medical advice, a diagnosis or a treatment plan.',
        ],
      },
      {
        heading: 'Accuracy',
        body: [
          'Results are AI-generated and may not always be 100% accurate. We do not promise any particular outcome.',
        ],
      },
      {
        heading: 'Acceptable use',
        body: [
          'Do not upload photos of other people without their permission, and do not misuse the service or try to break it.',
        ],
      },
      {
        heading: 'Changes to these terms',
        body: [
          'We may change these terms. The current version is the one shown on this page.',
        ],
      },
    ],
  },
  disclaimer: {
    title: 'Disclaimer',
    intro: DISCLAIMER,
    sections: [
      {
        heading: 'Not medical advice',
        body: [
          DISCLAIMER,
          'If you are worried about your skin, please see a doctor or dermatologist.',
        ],
      },
      {
        heading: 'Accuracy',
        body: ['Results are AI-generated and may not be 100% accurate.'],
      },
    ],
  },
  privacy: {
    title: 'Privacy',
    intro: 'How DailyFace uses your photo.',
    sections: [
      {
        heading: 'Your photo',
        body: [...CONSENT_NOTICE],
      },
    ],
  },
};
