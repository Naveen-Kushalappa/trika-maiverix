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
      <circle cx="32" cy="32" r="32" className="fill-brand" />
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
