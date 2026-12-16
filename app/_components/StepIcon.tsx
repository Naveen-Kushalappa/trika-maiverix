import type { ReactNode } from 'react';

// Step icon badge drawn as inline SVG (no image file). Hidden from screen
// readers because the ordered list already gives each step its order and title.
// One icon per step, matching what that step is about.
const ICON_PATHS: Record<number, ReactNode> = {
  1: (
    // Shield-check: agreeing to how the photo is used
    <path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6l7-3z M9 12.5l2 2 4-4.5" />
  ),
  2: (
    // Open book: following the photo guide
    <path d="M12 6c-1.8-1.6-5-1.8-8-.8v13c3-1 6.2-.8 8 .8 1.8-1.6 5-1.8 8-.8v-13c-3-1-6.2-.8-8 .8zM12 6v13" />
  ),
  3: (
    // Camera: adding a photo
    <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.3l1-2h6.4l1 2h2.3A1.5 1.5 0 0 1 20 8.5v9A1.5 1.5 0 0 1 18.5 19h-13A1.5 1.5 0 0 1 4 17.5v-9zM12 16a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z" />
  ),
  4: (
    // Report/document: reading the result
    <path d="M6 3.5h9l3 3v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-16a1 1 0 0 1 1-1zM8.5 11h7M8.5 14.5h7M8.5 18h4" />
  ),
};

export default function StepIcon({ number }: { number: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="28"
      height="28"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-7 w-7 text-brand sm:h-8 sm:w-8"
    >
      {ICON_PATHS[number] ?? null}
    </svg>
  );
}
