// Numbered step badge drawn as inline SVG (no image file). Hidden from screen
// readers because the ordered list already gives each step its number.
export default function StepIcon({ number }: { number: number }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width="64"
      height="64"
      aria-hidden="true"
      focusable="false"
      className="h-12 w-12 sm:h-16 sm:w-16"
    >
      <defs>
        <linearGradient id={`step-grad-${number}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--brand)" />
          <stop offset="100%" stopColor="var(--brand-dark)" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="32" fill={`url(#step-grad-${number})`} />
      <text
        x="32"
        y="33"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize="28"
        fontWeight="700"
        className="fill-brand-foreground"
      >
        {number}
      </text>
    </svg>
  );
}
