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
  /** Bold each item's short leading label (e.g. "Hosting:"), bullets only. */
  boldLead?: boolean;
  /** Render as a highlighted callout box with checkmark bullets (implies list). */
  highlight?: boolean;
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
    title: 'Privacy Policy',
    intro:
      'Last updated: December 17, 2026. This policy explains how DailyFace, operated by Trika Technologies ("we", "us"), handles your information when you use https://trika-maiverix.vercel.app/. In short: we use your face photo for one skin analysis, then discard it. We do not store it, share it, or use it to train AI.',
    sections: [
      {
        heading: 'Quick summary',
        highlight: true,
        body: [...CONSENT_NOTICE],
      },
      {
        heading: 'Information we collect',
        list: 'bullets',
        boldLead: true,
        body: [
          'Your face photo. You provide this when you take or upload a photo for analysis.',
          'Basic technical data. Like most websites, our hosting provider may automatically log your IP address, browser type, device type and the time of your visit. This helps us keep the service secure and working.',
          'Messages you send us. If you email us, we keep your email address and message so we can reply.',
          'We do not ask for your name, phone number or account details to use DailyFace.',
        ],
      },
      {
        heading: 'How we use your photo',
        list: 'bullets',
        boldLead: true,
        body: [
          'We use your photo only to generate your skin report. Specifically:',
          'It is processed once, for the analysis you requested.',
          'It is deleted as soon as your report is generated. We do not keep a copy on our servers.',
          'It is never shown publicly or to other users.',
          'It is never used to train or improve AI models.',
          'It is never sold.',
          'We do not use your photo to identify you, and we do not create a facial recognition template from it.',
        ],
      },
      {
        heading: 'Your consent',
        body: [
          'We ask for your clear consent before each photo is analysed. You can choose not to agree, and you can close the page at any time before uploading. Because we do not keep your photo, there is nothing to delete once your analysis is done.',
        ],
      },
      {
        heading: 'Service providers',
        list: 'bullets',
        boldLead: true,
        body: [
          'We use trusted providers to run DailyFace:',
          'Hosting: Vercel, which hosts our website.',
          'Image analysis: Google Gemini and Groq, which process your photo to produce the report. They may only use it to provide this service to us and may not keep it or use it for their own purposes.',
          'We do not share your information with anyone else unless the law requires us to.',
        ],
      },
      {
        heading: 'Security',
        body: [
          'Your photo is sent over an encrypted (HTTPS) connection. We limit how long any data exists to the shortest time needed to give you your result.',
        ],
      },
      {
        heading: 'Children',
        body: [
          'DailyFace is for people aged 18 and over. Please do not upload a photo of anyone under 18. If you believe a child has used DailyFace, contact us at support@dailyface.com.',
        ],
      },
      {
        heading: 'Your rights',
        body: [
          "Under applicable law, including India's Digital Personal Data Protection Act, 2023, you may have the right to know what personal data we hold about you, correct or delete it, withdraw your consent, and raise a complaint.",
          'Since we do not store your photo, we usually hold no personal data about you. To make a request, write to support@dailyface.com.',
        ],
      },
      {
        heading: 'Grievance officer',
        body: [
          'If you have a concern about how your data is handled, contact:',
          'Trika Technologies (trikatechnologies.com)',
          'Email: support@dailyface.com',
          'We aim to respond within 30 days. If you are not satisfied, you may complain to the Data Protection Board of India.',
        ],
      },
      {
        heading: 'Changes to this policy',
        body: [
          'We may update this policy from time to time. We will change the "Last updated" date at the top when we do. Please check this page now and then.',
        ],
      },
      {
        heading: 'Contact',
        body: ['Questions about privacy? Write to support@dailyface.com.'],
      },
    ],
  },
};
