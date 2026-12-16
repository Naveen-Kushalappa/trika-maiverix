// Draft text for the FAQ, About Us, Terms, Disclaimer and Privacy pages.
// Plain data (no React) so node:test can check it. All text is a draft for the
// team to review; none of it is legal advice.

import { CONSENT_NOTICE } from './consent.ts';
import { COPYRIGHT_OWNER, DISCLAIMER } from './site.ts';

export interface PageSection {
  heading: string;
  body: string[];
}

export interface PageContent {
  title: string;
  intro: string;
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
    intro: `${COPYRIGHT_OWNER} makes DailyFace.`,
    sections: [
      {
        heading: 'What DailyFace is',
        body: [
          'DailyFace looks at a face photo and gives cosmetic skin guidance. It aims to help people understand their skin in plain language before they choose skincare products.',
        ],
      },
      {
        heading: 'Who makes it',
        body: [
          `DailyFace is made by ${COPYRIGHT_OWNER}. Contact details will be added here later.`,
        ],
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
